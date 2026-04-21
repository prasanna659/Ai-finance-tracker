package com.wealthmind.repository;

import com.wealthmind.entity.Subscription;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    List<Subscription> findByUserOrderByMonthlyAmountDesc(User user);
    List<Subscription> findByUserAndStatus(User user, Subscription.Status status);
}
