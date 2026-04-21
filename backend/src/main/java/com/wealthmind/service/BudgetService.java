package com.wealthmind.service;

import com.wealthmind.dto.BudgetDto;
import com.wealthmind.entity.Budget;
import com.wealthmind.entity.User;
import com.wealthmind.repository.BudgetRepository;
import com.wealthmind.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final TransactionRepository transactionRepository;

    public List<BudgetDto> getBudgets(User user, String monthYear) {
        String my = monthYear != null ? monthYear : YearMonth.now().toString();
        List<Budget> budgets = budgetRepository.findByUserAndMonthYear(user, my);

        YearMonth ym = YearMonth.parse(my);
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();

        return budgets.stream().map(b -> {
            BigDecimal spent = transactionRepository.findTotalByUserCategoryAndDateRange(
                user, b.getCategory(), from, to);
            if (spent == null) spent = BigDecimal.ZERO;
            double pct = b.getMonthlyLimit().compareTo(BigDecimal.ZERO) > 0
                ? spent.divide(b.getMonthlyLimit(), 4, RoundingMode.HALF_UP).doubleValue() * 100
                : 0;
            String status = pct < 65 ? "GREEN" : pct < 85 ? "AMBER" : "RED";
            return BudgetDto.builder()
                .id(b.getId())
                .category(b.getCategory())
                .monthlyLimit(b.getMonthlyLimit())
                .monthYear(b.getMonthYear())
                .spent(spent)
                .percentUsed(pct)
                .status(status)
                .build();
        }).collect(Collectors.toList());
    }

    @Transactional
    public BudgetDto createBudget(User user, String category, BigDecimal limit, String monthYear) {
        String my = monthYear != null ? monthYear : YearMonth.now().toString();
        Budget budget = budgetRepository.findByUserAndCategoryAndMonthYear(user, category, my)
            .orElse(Budget.builder().user(user).category(category).monthYear(my).build());
        budget.setMonthlyLimit(limit);
        Budget saved = budgetRepository.save(budget);
        return BudgetDto.builder()
            .id(saved.getId())
            .category(saved.getCategory())
            .monthlyLimit(saved.getMonthlyLimit())
            .monthYear(saved.getMonthYear())
            .spent(BigDecimal.ZERO)
            .percentUsed(0.0)
            .status("GREEN")
            .build();
    }

    @Transactional
    public BudgetDto updateBudget(User user, Long id, BigDecimal limit) {
        Budget budget = budgetRepository.findById(id)
            .filter(b -> b.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Budget not found"));
        budget.setMonthlyLimit(limit);
        Budget saved = budgetRepository.save(budget);
        return BudgetDto.builder()
            .id(saved.getId())
            .category(saved.getCategory())
            .monthlyLimit(saved.getMonthlyLimit())
            .monthYear(saved.getMonthYear())
            .build();
    }

    public List<Map<String, Object>> suggestBudgets(User user) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(3);
        List<Object[]> categoryTotals = transactionRepository.findCategoryTotals(user, from, to);
        return categoryTotals.stream().map(row -> {
            BigDecimal avg = ((BigDecimal) row[1]).divide(BigDecimal.valueOf(3), 0, RoundingMode.HALF_UP);
            BigDecimal suggested = avg.multiply(BigDecimal.valueOf(0.9)).setScale(0, RoundingMode.HALF_UP);
            return Map.<String, Object>of(
                "category", row[0],
                "avgSpend", avg,
                "suggestedLimit", suggested
            );
        }).collect(Collectors.toList());
    }
}
