package com.wealthmind.repository;

import com.wealthmind.entity.NetWorthSnapshot;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NetWorthSnapshotRepository extends JpaRepository<NetWorthSnapshot, Long> {
    List<NetWorthSnapshot> findByUserOrderByDateDesc(User user);
}
