package com.wealthmind.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class BudgetDto {
    private Long id;
    private String category;
    private BigDecimal monthlyLimit;
    private String monthYear;
    private BigDecimal spent;
    private Double percentUsed;
    private String status; // GREEN, AMBER, RED
}
