package com.wealthmind.repository;

import com.wealthmind.entity.Payment;
import com.wealthmind.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Page<Payment> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);
    Optional<Payment> findByRazorpayOrderId(String orderId);
}
