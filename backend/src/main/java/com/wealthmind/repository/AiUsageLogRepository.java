package com.wealthmind.repository;

import com.wealthmind.entity.AiUsageLog;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;

public interface AiUsageLogRepository extends JpaRepository<AiUsageLog, Long> {

    @Query("SELECT COUNT(a) FROM AiUsageLog a WHERE a.user = :user AND a.date = :date")
    long countByUserAndDate(@Param("user") User user, @Param("date") LocalDate date);
}
