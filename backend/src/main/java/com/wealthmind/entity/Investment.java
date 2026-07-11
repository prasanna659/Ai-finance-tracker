package com.wealthmind.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "investments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Investment {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "user_id", nullable = false)
    private Long userId;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private InvestmentType type;
    
    @Column(nullable = false)
    private String name;
    
    @Column(length = 50)
    private String symbol;
    
    @Column(precision = 15, scale = 4, nullable = false)
    private BigDecimal quantity;
    
    @Column(precision = 15, scale = 2, nullable = false)
    private BigDecimal buyPrice;
    
    @Column(precision = 15, scale = 2)
    private BigDecimal currentPrice;
    
    @Column(nullable = false)
    private LocalDate buyDate;
    
    @Column(length = 100)
    private String broker;
    
    @Column(columnDefinition = "TEXT")
    private String notes;
    
    @Column(name = "created_at", updatable = false)
    private java.time.LocalDateTime createdAt;
    
    @Column(name = "updated_at")
    private java.time.LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = java.time.LocalDateTime.now();
        updatedAt = java.time.LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = java.time.LocalDateTime.now();
    }
    
    public enum InvestmentType {
        STOCK, MUTUAL_FUND, ETF, CRYPTO, GOLD, FIXED_DEPOSIT, OTHER
    }
    
    public BigDecimal getCurrentValue() {
        if (currentPrice != null && quantity != null) {
            return currentPrice.multiply(quantity);
        }
        return BigDecimal.ZERO;
    }
    
    public BigDecimal getInvestedValue() {
        if (buyPrice != null && quantity != null) {
            return buyPrice.multiply(quantity);
        }
        return BigDecimal.ZERO;
    }
    
    public BigDecimal getProfitLoss() {
        return getCurrentValue().subtract(getInvestedValue());
    }
    
    public BigDecimal getProfitLossPercentage() {
        BigDecimal invested = getInvestedValue();
        if (invested.compareTo(BigDecimal.ZERO) != 0) {
            return getProfitLoss()
                    .multiply(BigDecimal.valueOf(100))
                    .divide(invested, 2, java.math.RoundingMode.HALF_UP);
        }
        return BigDecimal.ZERO;
    }
}
