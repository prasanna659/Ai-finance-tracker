package com.wealthmind.service;

import com.wealthmind.entity.Subscription;
import com.wealthmind.entity.Transaction;
import com.wealthmind.entity.User;
import com.wealthmind.repository.SubscriptionRepository;
import com.wealthmind.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;
    private final TransactionRepository transactionRepository;

    public List<Map<String, Object>> getSubscriptions(User user) {
        return subscriptionRepository.findByUserOrderByMonthlyAmountDesc(user)
            .stream().map(s -> Map.<String, Object>of(
                "id", s.getId(),
                "merchant", s.getMerchant(),
                "monthlyAmount", s.getMonthlyAmount(),
                "status", s.getStatus(),
                "frequency", s.getFrequency(),
                "lastChargeDate", s.getLastChargeDate() != null ? s.getLastChargeDate() : ""
            )).collect(Collectors.toList());
    }

    @Transactional
    public List<Map<String, Object>> detectSubscriptions(User user) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusMonths(4);
        List<Transaction> transactions = transactionRepository.findByUserAndDateBetweenOrderByDateDesc(user, from, to);

        // Group by merchant
        Map<String, List<Transaction>> byMerchant = transactions.stream()
            .filter(t -> t.getType() == Transaction.Type.DEBIT)
            .collect(Collectors.groupingBy(t -> t.getMerchant().toLowerCase()));

        List<Subscription> detected = new ArrayList<>();
        for (Map.Entry<String, List<Transaction>> entry : byMerchant.entrySet()) {
            List<Transaction> txs = entry.getValue();
            if (txs.size() >= 2) {
                // Check if amounts are similar (within 10%)
                BigDecimal avgAmount = txs.stream()
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .divide(BigDecimal.valueOf(txs.size()), 2, RoundingMode.HALF_UP);

                boolean similarAmounts = txs.stream().allMatch(t -> {
                    double ratio = t.getAmount().doubleValue() / avgAmount.doubleValue();
                    return ratio >= 0.85 && ratio <= 1.15;
                });

                if (similarAmounts) {
                    String merchant = txs.get(0).getMerchant();
                    Optional<Subscription> existing = subscriptionRepository
                        .findByUserOrderByMonthlyAmountDesc(user).stream()
                        .filter(s -> s.getMerchant().equalsIgnoreCase(merchant))
                        .findFirst();

                    if (existing.isEmpty()) {
                        Subscription sub = Subscription.builder()
                            .user(user)
                            .merchant(merchant)
                            .monthlyAmount(avgAmount)
                            .status(Subscription.Status.ACTIVE)
                            .lastChargeDate(txs.get(0).getDate())
                            .frequency("MONTHLY")
                            .build();
                        detected.add(sub);
                    }
                }
            }
        }

        if (!detected.isEmpty()) {
            subscriptionRepository.saveAll(detected);
        }

        return getSubscriptions(user);
    }

    @Transactional
    public Map<String, Object> updateStatus(User user, Long id, String status) {
        Subscription sub = subscriptionRepository.findById(id)
            .filter(s -> s.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Subscription not found"));
        sub.setStatus(Subscription.Status.valueOf(status.toUpperCase()));
        subscriptionRepository.save(sub);
        return Map.of("id", sub.getId(), "status", sub.getStatus());
    }

    public Map<String, Object> getSubscriptionSummary(User user) {
        List<Subscription> active = subscriptionRepository.findByUserAndStatus(user, Subscription.Status.ACTIVE);
        BigDecimal monthlyBurn = active.stream()
            .map(Subscription::getMonthlyAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        return Map.of(
            "totalActive", active.size(),
            "monthlyBurn", monthlyBurn,
            "annualBurn", monthlyBurn.multiply(BigDecimal.valueOf(12))
        );
    }
}
