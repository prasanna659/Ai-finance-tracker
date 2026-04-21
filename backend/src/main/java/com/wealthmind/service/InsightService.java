package com.wealthmind.service;

import com.wealthmind.entity.User;
import com.wealthmind.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InsightService {

    private final TransactionRepository transactionRepository;
    private final AiService aiService;

    public Map<String, Object> getMonthlySummary(User user, String monthYear) {
        YearMonth ym = monthYear != null ? YearMonth.parse(monthYear) : YearMonth.now();
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();

        YearMonth prevYm = ym.minusMonths(1);
        LocalDate prevFrom = prevYm.atDay(1);
        LocalDate prevTo = prevYm.atEndOfMonth();

        List<Object[]> currentCats = transactionRepository.findCategoryTotals(user, from, to);
        List<Object[]> prevCats = transactionRepository.findCategoryTotals(user, prevFrom, prevTo);

        BigDecimal currentTotal = currentCats.stream()
            .map(r -> (BigDecimal) r[1]).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal prevTotal = prevCats.stream()
            .map(r -> (BigDecimal) r[1]).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> byCategory = new LinkedHashMap<>();
        for (Object[] row : currentCats) byCategory.put((String) row[0], (BigDecimal) row[1]);

        double changePercent = prevTotal.compareTo(BigDecimal.ZERO) > 0
            ? (currentTotal.subtract(prevTotal)).doubleValue() / prevTotal.doubleValue() * 100 : 0;

        String spendingContext = buildSpendingContext(user);
        String narrative = aiService.hasRemainingCalls(user)
            ? aiService.chat(user, "Generate a 2-sentence monthly spending summary for " + ym + ". Be specific with numbers.", spendingContext)
            : generateDefaultNarrative(currentTotal, prevTotal, ym.toString());

        return Map.of(
            "monthYear", ym.toString(),
            "totalSpent", currentTotal,
            "prevMonthTotal", prevTotal,
            "changePercent", changePercent,
            "byCategory", byCategory,
            "narrative", narrative
        );
    }

    public List<Map<String, Object>> getAnomalies(User user) {
        return transactionRepository.findByUserAndIsAnomalyTrueOrderByDateDesc(user)
            .stream().map(t -> Map.<String, Object>of(
                "id", t.getId(),
                "merchant", t.getMerchant(),
                "amount", t.getAmount(),
                "date", t.getDate(),
                "category", t.getCategory() != null ? t.getCategory() : "Unknown"
            )).collect(Collectors.toList());
    }

    public Map<String, Object> getPatterns(User user) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(3);

        List<Object[]> categoryTotals = transactionRepository.findCategoryTotals(user, from, to);
        List<Object[]> monthlyTotals = transactionRepository.findMonthlyTotals(user, from, to);

        Map<String, BigDecimal> byCategory = new LinkedHashMap<>();
        for (Object[] row : categoryTotals) byCategory.put((String) row[0], (BigDecimal) row[1]);

        List<Map<String, Object>> monthly = monthlyTotals.stream().map(row ->
            Map.<String, Object>of("month", row[0], "total", row[1])
        ).collect(Collectors.toList());

        return Map.of(
            "byCategory", byCategory,
            "monthly", monthly,
            "period", "Last 3 months"
        );
    }

    public String buildSpendingContext(User user) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(3);
        List<Object[]> cats = transactionRepository.findCategoryTotals(user, from, to);
        List<Object[]> monthly = transactionRepository.findMonthlyTotals(user, from, to);

        StringBuilder sb = new StringBuilder();
        sb.append("Category totals (3 months): ");
        for (Object[] row : cats) sb.append(row[0]).append("=₹").append(row[1]).append(", ");
        sb.append("| Monthly: ");
        for (Object[] row : monthly) sb.append(row[0]).append("=₹").append(row[1]).append(", ");
        return sb.toString();
    }

    private String generateDefaultNarrative(BigDecimal current, BigDecimal prev, String month) {
        if (prev.compareTo(BigDecimal.ZERO) == 0) return "Welcome! Start tracking your expenses to get insights.";
        BigDecimal diff = current.subtract(prev);
        if (diff.compareTo(BigDecimal.ZERO) < 0) {
            return String.format("Great job! You spent ₹%.0f less than last month in %s.", diff.abs(), month);
        }
        return String.format("You spent ₹%.0f more than last month in %s. Review your top categories.", diff, month);
    }
}
