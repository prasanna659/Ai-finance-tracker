package com.wealthmind.service;

import com.wealthmind.entity.Notification;
import com.wealthmind.entity.SavingsGoal;
import com.wealthmind.entity.User;
import com.wealthmind.repository.SavingsGoalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SavingsGoalService {

    private final SavingsGoalRepository goalRepository;
    private final NotificationService notificationService;

    public List<Map<String, Object>> getGoals(User user) {
        return goalRepository.findByUserOrderByCreatedAtDesc(user)
            .stream().map(this::toMap).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> createGoal(User user, String title, BigDecimal targetAmount,
                                           LocalDate targetDate, String category) {
        SavingsGoal goal = SavingsGoal.builder()
            .user(user)
            .title(title)
            .targetAmount(targetAmount)
            .currentAmount(BigDecimal.ZERO)
            .targetDate(targetDate)
            .category(category != null ? category : "General")
            .status(SavingsGoal.Status.ACTIVE)
            .build();
        return toMap(goalRepository.save(goal));
    }

    @Transactional
    public Map<String, Object> contribute(User user, Long goalId, BigDecimal amount) {
        SavingsGoal goal = findOwned(user, goalId);
        goal.setCurrentAmount(goal.getCurrentAmount().add(amount));

        boolean completed = goal.getCurrentAmount().compareTo(goal.getTargetAmount()) >= 0;
        if (completed) {
            goal.setStatus(SavingsGoal.Status.COMPLETED);
            notificationService.create(user, "Goal Achieved! 🎉",
                "Congratulations! You've reached your goal: " + goal.getTitle(),
                Notification.Type.GOAL_MILESTONE);
        }
        return toMap(goalRepository.save(goal));
    }

    @Transactional
    public Map<String, Object> updateGoal(User user, Long goalId, Map<String, Object> updates) {
        SavingsGoal goal = findOwned(user, goalId);
        if (updates.containsKey("title")) goal.setTitle(updates.get("title").toString());
        if (updates.containsKey("targetAmount")) goal.setTargetAmount(new BigDecimal(updates.get("targetAmount").toString()));
        if (updates.containsKey("targetDate") && updates.get("targetDate") != null) {
            goal.setTargetDate(LocalDate.parse(updates.get("targetDate").toString()));
        }
        if (updates.containsKey("status")) goal.setStatus(SavingsGoal.Status.valueOf(updates.get("status").toString().toUpperCase()));
        return toMap(goalRepository.save(goal));
    }

    @Transactional
    public void deleteGoal(User user, Long goalId) {
        SavingsGoal goal = findOwned(user, goalId);
        goalRepository.delete(goal);
    }

    private SavingsGoal findOwned(User user, Long id) {
        return goalRepository.findById(id)
            .filter(g -> g.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Goal not found"));
    }

    private Map<String, Object> toMap(SavingsGoal g) {
        double pct = g.getTargetAmount().compareTo(BigDecimal.ZERO) > 0
            ? g.getCurrentAmount().divide(g.getTargetAmount(), 4, RoundingMode.HALF_UP).doubleValue() * 100 : 0;
        double remaining = g.getTargetAmount().subtract(g.getCurrentAmount()).max(BigDecimal.ZERO).doubleValue();

        // Estimate months to completion
        String eta = null;
        if (g.getTargetDate() != null) {
            long months = ChronoUnit.MONTHS.between(LocalDate.now(), g.getTargetDate());
            eta = months <= 0 ? "Overdue" : months + " months";
        }

        Map<String, Object> map = new HashMap<>();
        map.put("id", g.getId());
        map.put("title", g.getTitle());
        map.put("targetAmount", g.getTargetAmount());
        map.put("currentAmount", g.getCurrentAmount());
        map.put("percentComplete", Math.min(pct, 100));
        map.put("remaining", remaining);
        map.put("targetDate", g.getTargetDate());
        map.put("category", g.getCategory());
        map.put("status", g.getStatus());
        map.put("eta", eta);
        map.put("createdAt", g.getCreatedAt());
        return map;
    }
}
