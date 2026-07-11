package com.wealthmind.controller;

import com.wealthmind.dto.CreateInvestmentRequest;
import com.wealthmind.dto.InvestmentDto;
import com.wealthmind.entity.Investment;
import com.wealthmind.service.InvestmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/investments")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class InvestmentController {
    
    private final InvestmentService investmentService;
    
    @PostMapping
    public ResponseEntity<InvestmentDto> createInvestment(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody CreateInvestmentRequest request) {
        InvestmentDto investment = investmentService.createInvestment(userId, request);
        return ResponseEntity.ok(investment);
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<InvestmentDto> updateInvestment(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id,
            @Valid @RequestBody CreateInvestmentRequest request) {
        InvestmentDto investment = investmentService.updateInvestment(userId, id, request);
        return ResponseEntity.ok(investment);
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInvestment(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id) {
        investmentService.deleteInvestment(userId, id);
        return ResponseEntity.noContent().build();
    }
    
    @GetMapping
    public ResponseEntity<List<InvestmentDto>> getUserInvestments(
            @AuthenticationPrincipal Long userId) {
        List<InvestmentDto> investments = investmentService.getUserInvestments(userId);
        return ResponseEntity.ok(investments);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<InvestmentDto> getInvestment(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id) {
        InvestmentDto investment = investmentService.getInvestment(userId, id);
        return ResponseEntity.ok(investment);
    }
    
    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getPortfolioSummary(
            @AuthenticationPrincipal Long userId) {
        Map<String, Object> summary = investmentService.getPortfolioSummary(userId);
        return ResponseEntity.ok(summary);
    }
    
    @GetMapping("/type/{type}")
    public ResponseEntity<List<InvestmentDto>> getInvestmentsByType(
            @AuthenticationPrincipal Long userId,
            @PathVariable Investment.InvestmentType type) {
        List<InvestmentDto> investments = investmentService.getInvestmentsByType(userId, type);
        return ResponseEntity.ok(investments);
    }
    
    @PatchMapping("/{id}/price")
    public ResponseEntity<InvestmentDto> updateCurrentPrice(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id,
            @RequestParam BigDecimal currentPrice) {
        InvestmentDto investment = investmentService.updateCurrentPrice(userId, id, currentPrice);
        return ResponseEntity.ok(investment);
    }
}
