package com.wealthmind.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "net_worth_snapshots")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class NetWorthSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "assets_json", columnDefinition = "JSON")
    private String assetsJson;

    @Column(name = "liabilities_json", columnDefinition = "JSON")
    private String liabilitiesJson;

    @Column(name = "total_assets")
    private BigDecimal totalAssets = BigDecimal.ZERO;

    @Column(name = "total_liabilities")
    private BigDecimal totalLiabilities = BigDecimal.ZERO;

    @Column(nullable = false)
    private LocalDate date;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }
}
