package com.wealthmind.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReceiptScanResult {
    private String merchant;
    private BigDecimal amount;
    private LocalDate date;
    private String category;
    private BigDecimal tax;
    private String paymentMethod;
    private String rawText;
    private boolean success;
    private String errorMessage;
}
