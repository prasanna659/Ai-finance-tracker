package com.wealthmind.repository;

import com.wealthmind.entity.SavingsGoal;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SavingsGoalRepository extends JpaRepository<SavingsGoal, Long> {
    List<SavingsGoal> findByUserOrderByCreatedAtDesc(User user);
    List<SavingsGoal> findByUserAndStatus(User user, SavingsGoal.Status status);
}
