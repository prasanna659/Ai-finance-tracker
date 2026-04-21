package com.wealthmind.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class WhatIfRequest {
    private String category;
    private BigDecimal currentSpend;
    private BigDecimal targetSpend;
    private Double investmentReturnPercent = 12.0;
}
