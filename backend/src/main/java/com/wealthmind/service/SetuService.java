package com.wealthmind.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wealthmind.entity.BankConsent;
import com.wealthmind.entity.Transaction;
import com.wealthmind.entity.User;
import com.wealthmind.repository.BankConsentRepository;
import com.wealthmind.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SetuService {

    private final BankConsentRepository bankConsentRepository;
    private final TransactionRepository transactionRepository;
    private final AiService aiService;
    private final ObjectMapper objectMapper;

    @Value("${setu.client-id:#{null}}")
    private String clientId;

    @Value("${setu.secret:#{null}}")
    private String secret;

    @Value("${setu.base-url:https://fiu-uat.setu.co}")
    private String baseUrl;

    /**
     * Creates a consent request with Setu AA and returns the redirect URL
     * for the user to authorize bank account access.
     */
    @Transactional
    public Map<String, Object> createConsentRequest(User user) {
        if (clientId == null || clientId.isBlank()) {
            log.warn("Setu credentials not configured, returning mock consent URL");
            String mockConsentId = "consent_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
            
            BankConsent consent = BankConsent.builder()
                .user(user)
                .consentId(mockConsentId)
                .status(BankConsent.Status.INITIATED)
                .consentDetails("{\"mock\": true}")
                .build();
            bankConsentRepository.save(consent);

            return Map.of(
                "consentId", mockConsentId,
                "url", "https://fiu-uat.setu.co/mock-consent?consentId=" + mockConsentId,
                "status", "INITIATED"
            );
        }

        try {
            WebClient client = WebClient.builder()
                .baseUrl(baseUrl)
                .defaultHeaders(h -> {
                    String creds = clientId + ":" + secret;
                    h.set("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                        creds.getBytes()));
                    h.set("Content-Type", "application/json");
                })
                .build();

            // Build consent request payload as per Setu AA specification
            Map<String, Object> consentRequest = Map.of(
                "ver", "1.0",
                "timestamp", LocalDateTime.now().toString(),
                "txnid", UUID.randomUUID().toString(),
                "ConsentDetail", Map.of(
                    "consentStart", LocalDateTime.now().toString(),
                    "consentExpiry", LocalDateTime.now().plusDays(30).toString(),
                    "consentMode", "VIEW",
                    "consentType", "ACCOUNTS",
                    "fetchType", "SUMMARY",
                    "dataFetchFrequency", "ONETIME",
                    "dataLife", "TILL_CONSENT_EXPIRY",
                    "consentPurpose", Map.of(
                        "code", "101",
                        "text", "Personal Finance Management"
                    ),
                    "Customer", Map.of(
                        "id", user.getId().toString()
                    ),
                    "FITypes", List.of("DEPOSIT", "CREDIT_CARD")
                )
            );

            Map<?, ?> response = client.post()
                .uri("/Consent/request")
                .bodyValue(consentRequest)
                .retrieve()
                .bodyToMono(Map.class)
                .block();

            if (response != null && response.containsKey("ConsentDetail")) {
                Map<?, ?> consentDetail = (Map<?, ?>) response.get("ConsentDetail");
                String consentId = (String) consentDetail.get("consentId");
                String url = (String) response.get("url");

                BankConsent consent = BankConsent.builder()
                    .user(user)
                    .consentId(consentId)
                    .status(BankConsent.Status.INITIATED)
                    .consentDetails(objectMapper.writeValueAsString(consentDetail))
                    .consentExpiry(LocalDateTime.now().plusDays(30))
                    .build();
                bankConsentRepository.save(consent);

                return Map.of(
                    "consentId", consentId,
                    "url", url,
                    "status", "INITIATED"
                );
            }
        } catch (Exception e) {
            log.error("Setu consent request failed: {}", e.getMessage());
            throw new RuntimeException("Failed to create consent request with Setu AA", e);
        }

        throw new RuntimeException("Invalid response from Setu AA");
    }

    /**
     * Fetches transaction data from Setu AA using the consent ID,
     * parses the financial information, categorizes transactions using AI,
     * and saves them to the database.
     */
    @Transactional
    public Map<String, Object> fetchAndSaveTransactions(String consentId) {
        BankConsent consent = bankConsentRepository.findByConsentId(consentId)
            .orElseThrow(() -> new IllegalArgumentException("Consent not found"));

        if (consent.getStatus() != BankConsent.Status.ACTIVE) {
            throw new IllegalStateException("Consent is not active. Current status: " + consent.getStatus());
        }

        if (clientId == null || clientId.isBlank()) {
            log.info("Setu credentials not configured, generating mock transactions");
            return generateMockTransactions(consent.getUser(), consent);
        }

        try {
            WebClient client = WebClient.builder()
                .baseUrl(baseUrl)
                .defaultHeaders(h -> {
                    String creds = clientId + ":" + secret;
                    h.set("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                        creds.getBytes()));
                    h.set("Content-Type", "application/json");
                })
                .build();

            // Build data fetch request
            Map<String, Object> fetchRequest = Map.of(
                "ver", "1.0",
                "timestamp", LocalDateTime.now().toString(),
                "txnid", UUID.randomUUID().toString(),
                "ConsentDetail", Map.of(
                    "consentId", consentId,
                    "consentMode", "DATA_FETCH"
                )
            );

            Map<?, ?> response = client.post()
                .uri("/FI/fetch")
                .bodyValue(fetchRequest)
                .retrieve()
                .bodyToMono(Map.class)
                .block();

            if (response != null && response.containsKey("FI")) {
                List<?> fiList = (List<?>) response.get("FI");
                List<Transaction> transactions = new ArrayList<>();

                for (Object fi : fiList) {
                    Map<?, ?> fiMap = (Map<?, ?>) fi;
                    if (fiMap.containsKey("Account")) {
                        List<?> accounts = (List<?>) fiMap.get("Account");
                        for (Object acc : accounts) {
                            Map<?, ?> accountMap = (Map<?, ?>) acc;
                            transactions.addAll(parseAccountTransactions(consent.getUser(), accountMap));
                        }
                    }
                }

                // Categorize transactions using AI
                List<String> merchants = transactions.stream()
                    .map(Transaction::getMerchant)
                    .toList();

                if (!merchants.isEmpty()) {
                    List<Map<String, Object>> categories = aiService.categorizeBatch(consent.getUser(), merchants);
                    for (int i = 0; i < transactions.size(); i++) {
                        if (i < categories.size()) {
                            Map<String, Object> cat = categories.get(i);
                            transactions.get(i).setCategory((String) cat.get("category"));
                            double conf = ((Number) cat.get("confidence")).doubleValue();
                            transactions.get(i).setConfidenceScore(BigDecimal.valueOf(conf));
                            transactions.get(i).setIsReviewed(conf >= 0.9);
                        }
                    }
                }

                List<Transaction> saved = transactionRepository.saveAll(transactions);
                
                consent.setStatus(BankConsent.Status.ACTIVE);
                bankConsentRepository.save(consent);

                return Map.of(
                    "success", true,
                    "transactionsImported", saved.size(),
                    "consentId", consentId
                );
            }
        } catch (Exception e) {
            log.error("Setu data fetch failed: {}", e.getMessage());
            consent.setStatus(BankConsent.Status.FAILED);
            bankConsentRepository.save(consent);
            throw new RuntimeException("Failed to fetch data from Setu AA", e);
        }

        throw new RuntimeException("Invalid response from Setu AA");
    }

    /**
     * Parses account transactions from Setu AA response format.
     */
    private List<Transaction> parseAccountTransactions(User user, Map<?, ?> accountMap) {
        List<Transaction> transactions = new ArrayList<>();
        
        if (accountMap.containsKey("Summary")) {
            Map<?, ?> summary = (Map<?, ?>) accountMap.get("Summary");
            // Could create/update Account entity here if needed
        }

        if (accountMap.containsKey("Transaction")) {
            List<?> txList = (List<?>) accountMap.get("Transaction");
            for (Object tx : txList) {
                Map<?, ?> txMap = (Map<?, ?>) tx;
                try {
                    Transaction transaction = Transaction.builder()
                        .user(user)
                        .merchant(cleanMerchant(txMap.get("narration")))
                        .amount(parseAmount(txMap.get("amount")))
                        .type(parseTransactionType(txMap.get("type")))
                        .date(parseDate(txMap.get("valueDt")))
                        .rawDescription(txMap.get("narration") != null ? txMap.get("narration").toString() : "")
                        .isReviewed(false)
                        .isAnomaly(false)
                        .build();
                    transactions.add(transaction);
                } catch (Exception e) {
                    log.warn("Failed to parse transaction: {}", e.getMessage());
                }
            }
        }

        return transactions;
    }

    /**
     * Generates mock transactions for demo/testing when Setu credentials are not configured.
     */
    private Map<String, Object> generateMockTransactions(User user, BankConsent consent) {
        List<Transaction> mockTransactions = List.of(
            Transaction.builder()
                .user(user)
                .merchant("Swiggy")
                .amount(new BigDecimal("450.00"))
                .type(Transaction.Type.DEBIT)
                .date(LocalDate.now().minusDays(1))
                .rawDescription("UPI/Swiggy/123456789")
                .isReviewed(false)
                .isAnomaly(false)
                .build(),
            Transaction.builder()
                .user(user)
                .merchant("Amazon Pay")
                .amount(new BigDecimal("2999.00"))
                .type(Transaction.Type.DEBIT)
                .date(LocalDate.now().minusDays(2))
                .rawDescription("UPI/Amazon/987654321")
                .isReviewed(false)
                .isAnomaly(false)
                .build(),
            Transaction.builder()
                .user(user)
                .merchant("Salary Credit")
                .amount(new BigDecimal("85000.00"))
                .type(Transaction.Type.CREDIT)
                .date(LocalDate.now().minusDays(5))
                .rawDescription("NEFT/SALARY/COMPANY")
                .isReviewed(false)
                .isAnomaly(false)
                .build()
        );

        // Categorize using AI
        List<String> merchants = mockTransactions.stream().map(Transaction::getMerchant).toList();
        List<Map<String, Object>> categories = aiService.categorizeBatch(user, merchants);
        
        for (int i = 0; i < mockTransactions.size(); i++) {
            if (i < categories.size()) {
                Map<String, Object> cat = categories.get(i);
                mockTransactions.get(i).setCategory((String) cat.get("category"));
                double conf = ((Number) cat.get("confidence")).doubleValue();
                mockTransactions.get(i).setConfidenceScore(BigDecimal.valueOf(conf));
                mockTransactions.get(i).setIsReviewed(conf >= 0.9);
            }
        }

        transactionRepository.saveAll(mockTransactions);
        consent.setStatus(BankConsent.Status.ACTIVE);
        bankConsentRepository.save(consent);

        return Map.of(
            "success", true,
            "transactionsImported", mockTransactions.size(),
            "consentId", consent.getConsentId(),
            "mock", true
        );
    }

    private String cleanMerchant(Object raw) {
        if (raw == null) return "Unknown";
        String str = raw.toString();
        return str.replaceAll("\\s+", " ")
            .replaceAll("(?i)(UPI|NEFT|IMPS|RTGS|REF|NO|TXN|ID|\\d{10,})", "")
            .trim()
            .substring(0, Math.min(str.trim().length(), 100));
    }

    private BigDecimal parseAmount(Object amount) {
        if (amount == null) return BigDecimal.ZERO;
        try {
            String cleaned = amount.toString().replaceAll("[^0-9.-]", "");
            return new BigDecimal(cleaned);
        } catch (Exception e) {
            return BigDecimal.ZERO;
        }
    }

    private Transaction.Type parseTransactionType(Object type) {
        if (type == null) return Transaction.Type.DEBIT;
        String typeStr = type.toString().toUpperCase();
        return typeStr.contains("CREDIT") || typeStr.contains("DEP") ? Transaction.Type.CREDIT : Transaction.Type.DEBIT;
    }

    private LocalDate parseDate(Object date) {
        if (date == null) return LocalDate.now();
        try {
            String dateStr = date.toString();
            if (dateStr.length() >= 10) {
                return LocalDate.parse(dateStr.substring(0, 10));
            }
            return LocalDate.now();
        } catch (Exception e) {
            return LocalDate.now();
        }
    }
}
