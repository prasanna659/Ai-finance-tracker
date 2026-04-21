package com.wealthmind.dto;

import com.wealthmind.entity.Transaction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class TransactionDto {
    private Long id;
    private String merchant;
    private BigDecimal amount;
    private Transaction.Type type;
    private LocalDate date;
    private String category;
    private BigDecimal confidenceScore;
    private Transaction.MoodTag moodTag;
    private Boolean isReviewed;
    private Boolean isAnomaly;
    private String notes;
    private Long accountId;
    private String accountName;
    private LocalDateTime createdAt;

    public static TransactionDto from(Transaction t) {
        return TransactionDto.builder()
            .id(t.getId())
            .merchant(t.getMerchant())
            .amount(t.getAmount())
            .type(t.getType())
            .date(t.getDate())
            .category(t.getCategory())
            .confidenceScore(t.getConfidenceScore())
            .moodTag(t.getMoodTag())
            .isReviewed(t.getIsReviewed())
            .isAnomaly(t.getIsAnomaly())
            .notes(t.getNotes())
            .accountId(t.getAccount() != null ? t.getAccount().getId() : null)
            .accountName(t.getAccount() != null ? t.getAccount().getName() : null)
            .createdAt(t.getCreatedAt())
            .build();
    }
}
