package com.wealthmind.service;

import com.wealthmind.entity.Account;
import com.wealthmind.entity.HealthScore;
import com.wealthmind.entity.User;
import com.wealthmind.repository.AccountRepository;
import com.wealthmind.repository.BudgetRepository;
import com.wealthmind.repository.HealthScoreRepository;
import com.wealthmind.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HealthScoreService {

    private final HealthScoreRepository healthScoreRepository;
    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final BudgetRepository budgetRepository;

    /**
     * Compute and persist a health score snapshot for today.
     * Score is 0–100, broken into 5 sub-components of 20 points each.
     */
    @Transactional
    public Map<String, Object> computeAndSave(User user) {
        int savingsScore        = computeSavingsScore(user);
        int budgetScore         = computeBudgetAdherenceScore(user);
        int debtScore           = computeDebtRatioScore(user);
        int emergencyScore      = computeEmergencyFundScore(user);
        int consistencyScore    = computeConsistencyScore(user);

        int overall = savingsScore + budgetScore + debtScore + emergencyScore + consistencyScore;

        HealthScore hs = HealthScore.builder()
            .user(user)
            .overallScore(overall)
            .savingsRateScore(savingsScore)
            .budgetAdherenceScore(budgetScore)
            .debtRatioScore(debtScore)
            .emergencyFundScore(emergencyScore)
            .spendingConsistencyScore(consistencyScore)
            .snapshotDate(LocalDate.now())
            .build();
        healthScoreRepository.save(hs);

        return buildResponse(hs);
    }

    public Map<String, Object> getLatest(User user) {
        return healthScoreRepository.findTopByUserOrderBySnapshotDateDesc(user)
            .map(this::buildResponse)
            .orElseGet(() -> computeAndSave(user));
    }

    public List<Map<String, Object>> getHistory(User user) {
        return healthScoreRepository.findByUserOrderBySnapshotDateDesc(user)
            .stream().map(this::buildResponse).collect(Collectors.toList());
    }

    // ── Score sub-components ─────────────────────────────────────────────────

    /** 20 pts: savings rate = (income - expenses) / income */
    private int computeSavingsScore(User user) {
        if (user.getMonthlyIncome() == null || user.getMonthlyIncome().compareTo(BigDecimal.ZERO) == 0) return 10;
        YearMonth current = YearMonth.now();
        List<Object[]> cats = transactionRepository.findCategoryTotals(user, current.atDay(1), current.atEndOfMonth());
        BigDecimal spent = cats.stream().map(r -> (BigDecimal) r[1]).reduce(BigDecimal.ZERO, BigDecimal::add);
        double rate = 1.0 - spent.divide(user.getMonthlyIncome(), 4, RoundingMode.HALF_UP).doubleValue();
        if (rate >= 0.30) return 20;
        if (rate >= 0.20) return 16;
        if (rate >= 0.10) return 12;
        if (rate >= 0.05) return 8;
        return 4;
    }

    /** 20 pts: budget adherence — what fraction of budget categories are GREEN */
    private int computeBudgetAdherenceScore(User user) {
        var budgets = budgetRepository.findByUserAndMonthYear(user, YearMonth.now().toString());
        if (budgets.isEmpty()) return 10;
        YearMonth current = YearMonth.now();
        long green = budgets.stream().filter(b -> {
            BigDecimal spent = transactionRepository.findTotalByUserCategoryAndDateRange(
                user, b.getCategory(), current.atDay(1), current.atEndOfMonth());
            if (spent == null) return true;
            return b.getMonthlyLimit().compareTo(BigDecimal.ZERO) > 0 &&
                   spent.divide(b.getMonthlyLimit(), 4, RoundingMode.HALF_UP).doubleValue() <= 0.85;
        }).count();
        double ratio = (double) green / budgets.size();
        return (int) Math.round(ratio * 20);
    }

    /** 20 pts: debt ratio — liabilities / total assets */
    private int computeDebtRatioScore(User user) {
        List<Account> accounts = accountRepository.findByUserOrderByTypeAscNameAsc(user);
        BigDecimal assets = accounts.stream()
            .filter(a -> !List.of(Account.Type.LOAN, Account.Type.CREDIT_CARD).contains(a.getType()))
            .map(Account::getBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal debt = accounts.stream()
            .filter(a -> List.of(Account.Type.LOAN, Account.Type.CREDIT_CARD).contains(a.getType()))
            .map(Account::getBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (assets.compareTo(BigDecimal.ZERO) == 0) return 10;
        double ratio = debt.divide(assets, 4, RoundingMode.HALF_UP).doubleValue();
        if (ratio == 0) return 20;
        if (ratio <= 0.2) return 18;
        if (ratio <= 0.4) return 14;
        if (ratio <= 0.6) return 10;
        if (ratio <= 0.8) return 6;
        return 2;
    }

    /** 20 pts: emergency fund — months of expenses covered by savings */
    private int computeEmergencyFundScore(User user) {
        BigDecimal savings = accountRepository.findByUserOrderByTypeAscNameAsc(user).stream()
            .filter(a -> a.getType() == Account.Type.SAVINGS || a.getType() == Account.Type.FD)
            .map(Account::getBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(3);
        List<Object[]> monthly = transactionRepository.findMonthlyTotals(user, from, to);
        if (monthly.isEmpty()) return 10;
        BigDecimal avgMonthly = monthly.stream().map(r -> (BigDecimal) r[1]).reduce(BigDecimal.ZERO, BigDecimal::add)
            .divide(BigDecimal.valueOf(monthly.size()), 2, RoundingMode.HALF_UP);
        if (avgMonthly.compareTo(BigDecimal.ZERO) == 0) return 10;
        double months = savings.divide(avgMonthly, 4, RoundingMode.HALF_UP).doubleValue();
        if (months >= 6) return 20;
        if (months >= 3) return 15;
        if (months >= 1) return 10;
        return 5;
    }

    /** 20 pts: spending consistency — low variance across last 3 months */
    private int computeConsistencyScore(User user) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(3);
        List<Object[]> monthly = transactionRepository.findMonthlyTotals(user, from, to);
        if (monthly.size() < 2) return 10;
        double[] amounts = monthly.stream().mapToDouble(r -> ((BigDecimal) r[1]).doubleValue()).toArray();
        double mean = Arrays.stream(amounts).average().orElse(0);
        if (mean == 0) return 10;
        double variance = Arrays.stream(amounts).map(v -> Math.pow(v - mean, 2)).average().orElse(0);
        double cv = Math.sqrt(variance) / mean; // coefficient of variation
        if (cv <= 0.1) return 20;
        if (cv <= 0.2) return 16;
        if (cv <= 0.35) return 12;
        if (cv <= 0.5) return 8;
        return 4;
    }

    private Map<String, Object> buildResponse(HealthScore hs) {
        String grade = hs.getOverallScore() >= 80 ? "A" :
                       hs.getOverallScore() >= 65 ? "B" :
                       hs.getOverallScore() >= 50 ? "C" :
                       hs.getOverallScore() >= 35 ? "D" : "F";

        List<String> suggestions = buildSuggestions(hs);

        Map<String, Object> components = new LinkedHashMap<>();
        components.put("savingsRate", hs.getSavingsRateScore());
        components.put("budgetAdherence", hs.getBudgetAdherenceScore());
        components.put("debtRatio", hs.getDebtRatioScore());
        components.put("emergencyFund", hs.getEmergencyFundScore());
        components.put("spendingConsistency", hs.getSpendingConsistencyScore());

        return Map.of(
            "score", hs.getOverallScore(),
            "grade", grade,
            "components", components,
            "suggestions", suggestions,
            "snapshotDate", hs.getSnapshotDate().toString()
        );
    }

    private List<String> buildSuggestions(HealthScore hs) {
        List<String> tips = new ArrayList<>();
        if (hs.getSavingsRateScore() < 12) tips.add("Aim to save at least 20% of your monthly income.");
        if (hs.getBudgetAdherenceScore() < 12) tips.add("More than 15% of your budget categories are overspent this month.");
        if (hs.getDebtRatioScore() < 10) tips.add("Your debt is high relative to your assets. Focus on debt reduction.");
        if (hs.getEmergencyFundScore() < 10) tips.add("Build an emergency fund covering at least 3 months of expenses.");
        if (hs.getSpendingConsistencyScore() < 10) tips.add("Your spending varies a lot month-to-month. Try maintaining a consistent budget.");
        if (tips.isEmpty()) tips.add("Great financial health! Keep maintaining your current habits.");
        return tips;
    }
}
