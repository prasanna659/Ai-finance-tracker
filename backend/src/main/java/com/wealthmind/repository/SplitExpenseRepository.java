package com.wealthmind.repository;

import com.wealthmind.entity.SplitExpense;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SplitExpenseRepository extends JpaRepository<SplitExpense, Long> {
    List<SplitExpense> findByUserOrderByDateDesc(User user);
}
