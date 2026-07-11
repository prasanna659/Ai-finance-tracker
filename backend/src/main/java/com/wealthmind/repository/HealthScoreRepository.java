package com.wealthmind.repository;

import com.wealthmind.entity.HealthScore;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface HealthScoreRepository extends JpaRepository<HealthScore, Long> {
    List<HealthScore> findByUserOrderBySnapshotDateDesc(User user);
    Optional<HealthScore> findTopByUserOrderBySnapshotDateDesc(User user);
}
