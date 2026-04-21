package com.wealthmind.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "subscriptions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Subscription {

    public enum Status { ACTIVE, CANCELLED, PAUSED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String merchant;

    @Column(name = "monthly_amount", nullable = false)
    private BigDecimal monthlyAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.ACTIVE;

    @Column(name = "detected_at")
    private LocalDateTime detectedAt;

    @Column(name = "last_charge_date")
    private LocalDate lastChargeDate;

    @Column(nullable = false)
    private String frequency = "MONTHLY";

    @PrePersist
    protected void onCreate() { detectedAt = LocalDateTime.now(); }
}
