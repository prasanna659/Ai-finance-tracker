package com.wealthmind.dto;

import com.wealthmind.entity.Investment;
import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateInvestmentRequest {
    
    @NotNull(message = "Type is required")
    private Investment.InvestmentType type;
    
    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    private String name;
    
    @Size(max = 50, message = "Symbol must not exceed 50 characters")
    private String symbol;
    
    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.0001", message = "Quantity must be greater than 0")
    private BigDecimal quantity;
    
    @NotNull(message = "Buy price is required")
    @DecimalMin(value = "0.01", message = "Buy price must be greater than 0")
    private BigDecimal buyPrice;
    
    private BigDecimal currentPrice;
    
    @NotNull(message = "Buy date is required")
    private LocalDate buyDate;
    
    @Size(max = 100, message = "Broker must not exceed 100 characters")
    private String broker;
    
    private String notes;
}
