package com.wealthmind.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_usage_log")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AiUsageLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "call_type", nullable = false)
    private String callType;

    @Column(nullable = false)
    private LocalDate date;

    @Column(name = "tokens_used")
    private Integer tokensUsed = 0;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }
}
