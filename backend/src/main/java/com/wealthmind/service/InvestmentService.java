package com.wealthmind.service;

import com.wealthmind.dto.CreateInvestmentRequest;
import com.wealthmind.dto.InvestmentDto;
import com.wealthmind.entity.Investment;
import com.wealthmind.repository.InvestmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class InvestmentService {
    
    private final InvestmentRepository investmentRepository;
    
    public InvestmentDto createInvestment(Long userId, CreateInvestmentRequest request) {
        Investment investment = Investment.builder()
                .userId(userId)
                .type(request.getType())
                .name(request.getName())
                .symbol(request.getSymbol())
                .quantity(request.getQuantity())
                .buyPrice(request.getBuyPrice())
                .currentPrice(request.getCurrentPrice() != null ? request.getCurrentPrice() : request.getBuyPrice())
                .buyDate(request.getBuyDate())
                .broker(request.getBroker())
                .notes(request.getNotes())
                .build();
        
        investment = investmentRepository.save(investment);
        return InvestmentDto.fromEntity(investment);
    }
    
    public InvestmentDto updateInvestment(Long userId, Long investmentId, CreateInvestmentRequest request) {
        Investment investment = investmentRepository.findByIdAndUserId(investmentId, userId)
                .orElseThrow(() -> new RuntimeException("Investment not found"));
        
        investment.setType(request.getType());
        investment.setName(request.getName());
        investment.setSymbol(request.getSymbol());
        investment.setQuantity(request.getQuantity());
        investment.setBuyPrice(request.getBuyPrice());
        investment.setCurrentPrice(request.getCurrentPrice() != null ? request.getCurrentPrice() : investment.getCurrentPrice());
        investment.setBuyDate(request.getBuyDate());
        investment.setBroker(request.getBroker());
        investment.setNotes(request.getNotes());
        
        investment = investmentRepository.save(investment);
        return InvestmentDto.fromEntity(investment);
    }
    
    public void deleteInvestment(Long userId, Long investmentId) {
        Investment investment = investmentRepository.findByIdAndUserId(investmentId, userId)
                .orElseThrow(() -> new RuntimeException("Investment not found"));
        investmentRepository.delete(investment);
    }
    
    @Transactional(readOnly = true)
    public List<InvestmentDto> getUserInvestments(Long userId) {
        return investmentRepository.findByUserIdOrderByBuyDateDesc(userId).stream()
                .map(InvestmentDto::fromEntity)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public InvestmentDto getInvestment(Long userId, Long investmentId) {
        Investment investment = investmentRepository.findByIdAndUserId(investmentId, userId)
                .orElseThrow(() -> new RuntimeException("Investment not found"));
        return InvestmentDto.fromEntity(investment);
    }
    
    @Transactional(readOnly = true)
    public Map<String, Object> getPortfolioSummary(Long userId) {
        List<Investment> investments = investmentRepository.findByUserIdOrderByBuyDateDesc(userId);
        
        BigDecimal totalInvested = investments.stream()
                .map(Investment::getInvestedValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        BigDecimal totalCurrentValue = investments.stream()
                .map(Investment::getCurrentValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        BigDecimal totalProfitLoss = totalCurrentValue.subtract(totalInvested);
        
        BigDecimal totalProfitLossPercentage = totalInvested.compareTo(BigDecimal.ZERO) != 0
                ? totalProfitLoss.multiply(BigDecimal.valueOf(100))
                        .divide(totalInvested, 2, java.math.RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        
        Map<Investment.InvestmentType, BigDecimal> allocationByType = investments.stream()
                .collect(Collectors.groupingBy(
                        Investment::getType,
                        Collectors.reducing(BigDecimal.ZERO, Investment::getCurrentValue, BigDecimal::add)
                ));
        
        return Map.of(
                "totalInvested", totalInvested,
                "totalCurrentValue", totalCurrentValue,
                "totalProfitLoss", totalProfitLoss,
                "totalProfitLossPercentage", totalProfitLossPercentage,
                "allocationByType", allocationByType,
                "totalInvestments", investments.size()
        );
    }
    
    @Transactional(readOnly = true)
    public List<InvestmentDto> getInvestmentsByType(Long userId, Investment.InvestmentType type) {
        return investmentRepository.findByUserIdAndType(userId, type).stream()
                .map(InvestmentDto::fromEntity)
                .collect(Collectors.toList());
    }
    
    public InvestmentDto updateCurrentPrice(Long userId, Long investmentId, BigDecimal currentPrice) {
        Investment investment = investmentRepository.findByIdAndUserId(investmentId, userId)
                .orElseThrow(() -> new RuntimeException("Investment not found"));
        investment.setCurrentPrice(currentPrice);
        investment = investmentRepository.save(investment);
        return InvestmentDto.fromEntity(investment);
    }
}
