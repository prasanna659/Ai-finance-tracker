package com.wealthmind.controller;

import com.wealthmind.dto.BudgetDto;
import com.wealthmind.entity.User;
import com.wealthmind.service.BudgetService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/budgets")
@RequiredArgsConstructor
public class BudgetController {

    private final BudgetService budgetService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<BudgetDto>> getBudgets(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(required = false) String monthYear) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(budgetService.getBudgets(user, monthYear));
    }

    @PostMapping
    public ResponseEntity<BudgetDto> createBudget(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(budgetService.createBudget(
            user,
            (String) body.get("category"),
            new BigDecimal(body.get("monthlyLimit").toString()),
            (String) body.get("monthYear")
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BudgetDto> updateBudget(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(budgetService.updateBudget(
            user, id, new BigDecimal(body.get("monthlyLimit").toString())
        ));
    }

    @GetMapping("/suggestions")
    public ResponseEntity<List<Map<String, Object>>> getSuggestions(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(budgetService.suggestBudgets(user));
    }
}
