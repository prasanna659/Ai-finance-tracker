package com.wealthmind.repository;

import com.wealthmind.entity.BillReminder;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface BillReminderRepository extends JpaRepository<BillReminder, Long> {
    List<BillReminder> findByUserOrderByDueDateAsc(User user);

    @Query("SELECT b FROM BillReminder b WHERE b.user = :user AND b.dueDate BETWEEN :from AND :to AND b.isPaid = false ORDER BY b.dueDate ASC")
    List<BillReminder> findUpcoming(@Param("user") User user, @Param("from") LocalDate from, @Param("to") LocalDate to);
}
