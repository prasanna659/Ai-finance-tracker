package com.wealthmind.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Transaction {

    public enum Type { DEBIT, CREDIT }
    public enum MoodTag { IMPULSE, PLANNED, REGRET, NECESSITY }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id")
    private Account account;

    @Column(nullable = false)
    private String merchant;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Type type = Type.DEBIT;

    @Column(nullable = false)
    private LocalDate date;

    private String category;

    @Column(name = "confidence_score")
    private BigDecimal confidenceScore;

    @Enumerated(EnumType.STRING)
    @Column(name = "mood_tag")
    private MoodTag moodTag;

    @Column(name = "is_reviewed")
    private Boolean isReviewed = false;

    @Column(name = "is_anomaly")
    private Boolean isAnomaly = false;

    @Column(name = "raw_description", columnDefinition = "TEXT")
    private String rawDescription;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }
}
