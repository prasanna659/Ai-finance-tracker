package com.wealthmind.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "receipt_scans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReceiptScan {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "user_id", nullable = false)
    private Long userId;
    
    @Column(nullable = false)
    private String fileName;
    
    @Column(nullable = false)
    private String filePath;
    
    @Column(nullable = false)
    private Long fileSize;
    
    @Column(nullable = false)
    private String mimeType;
    
    @Column(name = "extracted_merchant")
    private String extractedMerchant;
    
    @Column(name = "extracted_amount", precision = 15, scale = 2)
    private BigDecimal extractedAmount;
    
    @Column(name = "extracted_date")
    private LocalDate extractedDate;
    
    @Column(name = "extracted_category")
    private String extractedCategory;
    
    @Column(name = "extracted_tax", precision = 15, scale = 2)
    private BigDecimal extractedTax;
    
    @Column(name = "extracted_payment_method")
    private String extractedPaymentMethod;
    
    @Column(columnDefinition = "TEXT")
    private String rawText;
    
    @Column(name = "transaction_id")
    private Long transactionId;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ScanStatus scanStatus;
    
    @Column(name = "created_at", updatable = false)
    private java.time.LocalDateTime createdAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = java.time.LocalDateTime.now();
        if (scanStatus == null) {
            scanStatus = ScanStatus.PENDING;
        }
    }
    
    public enum ScanStatus {
        PENDING, PROCESSED, FAILED
    }
}
