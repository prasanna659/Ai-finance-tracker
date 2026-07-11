package com.wealthmind.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "health_scores")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HealthScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "overall_score", nullable = false)
    private Integer overallScore;

    @Column(name = "savings_rate_score")
    private Integer savingsRateScore = 0;

    @Column(name = "budget_adherence_score")
    private Integer budgetAdherenceScore = 0;

    @Column(name = "debt_ratio_score")
    private Integer debtRatioScore = 0;

    @Column(name = "emergency_fund_score")
    private Integer emergencyFundScore = 0;

    @Column(name = "spending_consistency_score")
    private Integer spendingConsistencyScore = 0;

    @Column(name = "snapshot_date", nullable = false)
    private LocalDate snapshotDate;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }
}
