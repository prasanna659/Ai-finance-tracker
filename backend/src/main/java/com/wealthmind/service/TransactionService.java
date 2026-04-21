package com.wealthmind.service;

import com.wealthmind.dto.TransactionDto;
import com.wealthmind.entity.*;
import com.wealthmind.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final AiFewShotExampleRepository fewShotExampleRepository;
    private final AiService aiService;

    private static final List<DateTimeFormatter> DATE_FORMATS = List.of(
        DateTimeFormatter.ofPattern("dd/MM/yyyy"),
        DateTimeFormatter.ofPattern("dd-MM-yyyy"),
        DateTimeFormatter.ofPattern("yyyy-MM-dd"),
        DateTimeFormatter.ofPattern("MM/dd/yyyy"),
        DateTimeFormatter.ofPattern("dd MMM yyyy"),
        DateTimeFormatter.ofPattern("d MMM yyyy"),
        DateTimeFormatter.ofPattern("dd-MMM-yyyy")
    );

    public Page<TransactionDto> getTransactions(User user, int page, int size) {
        Page<Transaction> txPage = transactionRepository.findByUserOrderByDateDesc(
            user, PageRequest.of(page, size, Sort.by("date").descending())
        );
        return txPage.map(TransactionDto::from);
    }

    public List<TransactionDto> getTransactionsByDateRange(User user, LocalDate from, LocalDate to, String category) {
        return transactionRepository.findByUserAndFilters(user, from, to, category)
            .stream().map(TransactionDto::from).collect(Collectors.toList());
    }

    public List<TransactionDto> getPendingReview(User user) {
        return transactionRepository.findByUserAndIsReviewedFalseOrderByDateDesc(user)
            .stream().map(TransactionDto::from).collect(Collectors.toList());
    }

    public List<TransactionDto> getAnomalies(User user) {
        return transactionRepository.findByUserAndIsAnomalyTrueOrderByDateDesc(user)
            .stream().map(TransactionDto::from).collect(Collectors.toList());
    }

    @Transactional
    public TransactionDto updateCategory(User user, Long txId, String category) {
        Transaction tx = transactionRepository.findById(txId)
            .filter(t -> t.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Transaction not found"));

        String oldCategory = tx.getCategory();
        tx.setCategory(category);
        tx.setIsReviewed(true);
        tx.setConfidenceScore(BigDecimal.ONE);
        transactionRepository.save(tx);

        // Save as few-shot example
        if (!category.equals(oldCategory)) {
            fewShotExampleRepository.findByUserAndMerchant(user, tx.getMerchant().toLowerCase())
                .ifPresentOrElse(
                    ex -> { ex.setCorrectCategory(category); fewShotExampleRepository.save(ex); },
                    () -> fewShotExampleRepository.save(AiFewShotExample.builder()
                        .user(user).merchant(tx.getMerchant().toLowerCase()).correctCategory(category).build())
                );
        }
        return TransactionDto.from(tx);
    }

    @Transactional
    public TransactionDto updateMoodTag(User user, Long txId, Transaction.MoodTag moodTag) {
        Transaction tx = transactionRepository.findById(txId)
            .filter(t -> t.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Transaction not found"));
        tx.setMoodTag(moodTag);
        return TransactionDto.from(transactionRepository.save(tx));
    }

    @Transactional
    public Map<String, Object> uploadCsv(User user, MultipartFile file, String bankFormat) {
        List<TransactionDto> imported = new ArrayList<>();
        List<Map<String, Object>> errors = new ArrayList<>();
        int rowNum = 0;

        try (CSVParser parser = CSVFormat.DEFAULT.builder()
            .setHeader()
            .setSkipHeaderRecord(true)
            .setIgnoreHeaderCase(true)
            .setTrim(true)
            .build()
            .parse(new InputStreamReader(file.getInputStream()))) {

            List<String> merchants = new ArrayList<>();
            List<Transaction> transactions = new ArrayList<>();

            for (CSVRecord record : parser) {
                rowNum++;
                try {
                    Transaction tx = parseRecord(user, record, bankFormat);
                    if (tx != null) {
                        transactions.add(tx);
                        merchants.add(tx.getMerchant());
                    }
                } catch (Exception e) {
                    errors.add(Map.of("row", rowNum, "error", e.getMessage()));
                }
            }

            // Batch categorize
            if (!merchants.isEmpty()) {
                List<Map<String, Object>> categories = aiService.categorizeBatch(user, merchants);
                for (int i = 0; i < transactions.size(); i++) {
                    Transaction tx = transactions.get(i);
                    if (i < categories.size()) {
                        Map<String, Object> cat = categories.get(i);
                        tx.setCategory((String) cat.get("category"));
                        double conf = ((Number) cat.get("confidence")).doubleValue();
                        tx.setConfidenceScore(BigDecimal.valueOf(conf));
                        tx.setIsReviewed(conf >= 0.9);
                    }
                    // Anomaly detection
                    checkAnomaly(user, tx);
                }
            }

            List<Transaction> saved = transactionRepository.saveAll(transactions);
            imported = saved.stream().map(TransactionDto::from).collect(Collectors.toList());

        } catch (Exception e) {
            log.error("CSV upload failed", e);
            errors.add(Map.of("row", rowNum, "error", "File parsing failed: " + e.getMessage()));
        }

        return Map.of(
            "imported", imported.size(),
            "transactions", imported,
            "errors", errors
        );
    }

    private Transaction parseRecord(User user, CSVRecord record, String bankFormat) {
        String merchant = "";
        BigDecimal amount = BigDecimal.ZERO;
        LocalDate date = LocalDate.now();
        Transaction.Type type = Transaction.Type.DEBIT;

        try {
            switch (bankFormat != null ? bankFormat.toUpperCase() : "GENERIC") {
                case "SBI" -> {
                    date = parseDate(getField(record, "Txn Date", "Date"));
                    merchant = cleanMerchant(getField(record, "Description", "Narration", "Particulars"));
                    String debit = getField(record, "Debit", "Withdrawal Amt.");
                    String credit = getField(record, "Credit", "Deposit Amt.");
                    if (!debit.isEmpty() && !debit.equals("0") && !debit.equals("-")) {
                        amount = parseMoney(debit);
                        type = Transaction.Type.DEBIT;
                    } else {
                        amount = parseMoney(credit);
                        type = Transaction.Type.CREDIT;
                    }
                }
                case "HDFC" -> {
                    date = parseDate(getField(record, "Date", "Value Date"));
                    merchant = cleanMerchant(getField(record, "Narration", "Description"));
                    String debit = getField(record, "Withdrawal Amt.(INR)", "Debit Amount", "Debit");
                    String credit = getField(record, "Deposit Amt.(INR)", "Credit Amount", "Credit");
                    if (!debit.isEmpty() && !debit.equals("0.00")) {
                        amount = parseMoney(debit);
                        type = Transaction.Type.DEBIT;
                    } else {
                        amount = parseMoney(credit);
                        type = Transaction.Type.CREDIT;
                    }
                }
                case "ICICI" -> {
                    date = parseDate(getField(record, "Transaction Date", "Value Date", "Date"));
                    merchant = cleanMerchant(getField(record, "Transaction Remarks", "Description", "Narration"));
                    String debit = getField(record, "Withdrawal Amount (INR )", "Debit", "Amount");
                    String credit = getField(record, "Deposit Amount (INR )", "Credit");
                    if (!debit.isEmpty() && !debit.equals("0.00")) {
                        amount = parseMoney(debit);
                        type = Transaction.Type.DEBIT;
                    } else {
                        amount = parseMoney(credit);
                        type = Transaction.Type.CREDIT;
                    }
                }
                default -> {
                    date = parseDate(getField(record, "date", "Date", "Transaction Date"));
                    merchant = cleanMerchant(getField(record, "description", "Description", "merchant", "Merchant", "narration", "Narration"));
                    String amtStr = getField(record, "amount", "Amount", "debit", "Debit");
                    amount = parseMoney(amtStr);
                    String typeStr = getField(record, "type", "Type", "transaction_type");
                    type = typeStr.equalsIgnoreCase("credit") ? Transaction.Type.CREDIT : Transaction.Type.DEBIT;
                }
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("Parse error: " + e.getMessage());
        }

        if (merchant.isEmpty() || amount.compareTo(BigDecimal.ZERO) == 0) return null;

        return Transaction.builder()
            .user(user)
            .merchant(merchant)
            .amount(amount)
            .type(type)
            .date(date)
            .rawDescription(merchant)
            .isReviewed(false)
            .isAnomaly(false)
            .build();
    }

    private void checkAnomaly(User user, Transaction tx) {
        try {
            BigDecimal avg = transactionRepository.findAvgAmountByUserAndMerchant(user, tx.getMerchant());
            if (avg != null && avg.compareTo(BigDecimal.ZERO) > 0) {
                double ratio = tx.getAmount().doubleValue() / avg.doubleValue();
                if (ratio > 2.5) {
                    tx.setIsAnomaly(true);
                }
            }
        } catch (Exception ignored) {}
    }

    private String getField(CSVRecord record, String... fieldNames) {
        for (String name : fieldNames) {
            try {
                String val = record.get(name);
                if (val != null && !val.trim().isEmpty()) return val.trim();
            } catch (Exception ignored) {}
        }
        return "";
    }

    private LocalDate parseDate(String dateStr) {
        if (dateStr == null || dateStr.isEmpty()) return LocalDate.now();
        for (DateTimeFormatter fmt : DATE_FORMATS) {
            try { return LocalDate.parse(dateStr.trim(), fmt); } catch (DateTimeParseException ignored) {}
        }
        return LocalDate.now();
    }

    private BigDecimal parseMoney(String value) {
        if (value == null || value.isEmpty()) return BigDecimal.ZERO;
        String cleaned = value.replaceAll("[^0-9.]", "");
        if (cleaned.isEmpty()) return BigDecimal.ZERO;
        try { return new BigDecimal(cleaned); } catch (Exception e) { return BigDecimal.ZERO; }
    }

    private String cleanMerchant(String raw) {
        if (raw == null) return "Unknown";
        return raw.replaceAll("\\s+", " ")
            .replaceAll("(?i)(UPI|NEFT|IMPS|RTGS|REF|NO|TXN|ID|\\d{10,})", "")
            .trim()
            .substring(0, Math.min(raw.trim().length(), 100));
    }

    public Map<String, Object> getSpendingSummary(User user, LocalDate from, LocalDate to) {
        List<Object[]> categoryTotals = transactionRepository.findCategoryTotals(user, from, to);
        List<Object[]> monthlyTotals = transactionRepository.findMonthlyTotals(user, from, to);

        Map<String, BigDecimal> byCategory = new LinkedHashMap<>();
        for (Object[] row : categoryTotals) {
            byCategory.put((String) row[0], (BigDecimal) row[1]);
        }

        Map<String, BigDecimal> byMonth = new LinkedHashMap<>();
        for (Object[] row : monthlyTotals) {
            byMonth.put((String) row[0], (BigDecimal) row[1]);
        }

        BigDecimal total = byCategory.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);

        return Map.of(
            "byCategory", byCategory,
            "byMonth", byMonth,
            "totalSpent", total,
            "from", from,
            "to", to
        );
    }
}
