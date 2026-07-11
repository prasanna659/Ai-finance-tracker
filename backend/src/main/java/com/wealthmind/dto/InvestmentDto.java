package com.wealthmind.dto;

import com.wealthmind.entity.Investment;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvestmentDto {
    private Long id;
    private Long userId;
    private Investment.InvestmentType type;
    private String name;
    private String symbol;
    private BigDecimal quantity;
    private BigDecimal buyPrice;
    private BigDecimal currentPrice;
    private LocalDate buyDate;
    private String broker;
    private String notes;
    private BigDecimal currentValue;
    private BigDecimal investedValue;
    private BigDecimal profitLoss;
    private BigDecimal profitLossPercentage;
    
    public static InvestmentDto fromEntity(Investment investment) {
        return InvestmentDto.builder()
                .id(investment.getId())
                .userId(investment.getUserId())
                .type(investment.getType())
                .name(investment.getName())
                .symbol(investment.getSymbol())
                .quantity(investment.getQuantity())
                .buyPrice(investment.getBuyPrice())
                .currentPrice(investment.getCurrentPrice())
                .buyDate(investment.getBuyDate())
                .broker(investment.getBroker())
                .notes(investment.getNotes())
                .currentValue(investment.getCurrentValue())
                .investedValue(investment.getInvestedValue())
                .profitLoss(investment.getProfitLoss())
                .profitLossPercentage(investment.getProfitLossPercentage())
                .build();
    }
}
