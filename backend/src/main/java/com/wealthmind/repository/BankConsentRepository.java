package com.wealthmind.repository;

import com.wealthmind.entity.BankConsent;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BankConsentRepository extends JpaRepository<BankConsent, Long> {
    Optional<BankConsent> findByConsentId(String consentId);
    List<BankConsent> findByUserOrderByCreatedAtDesc(User user);
}
