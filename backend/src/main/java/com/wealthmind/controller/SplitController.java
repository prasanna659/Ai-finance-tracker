package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.SplitExpenseService;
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
@RequestMapping("/api/splits")
@RequiredArgsConstructor
public class SplitController {

    private final SplitExpenseService splitExpenseService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getSplits(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(splitExpenseService.getSplits(user));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createSplit(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> members = (List<Map<String, Object>>) body.get("members");
        return ResponseEntity.ok(splitExpenseService.createSplit(
            user,
            body.get("title").toString(),
            new BigDecimal(body.get("totalAmount").toString()),
            members
        ));
    }

    @GetMapping("/{id}/settlement")
    public ResponseEntity<Map<String, Object>> getSettlement(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(splitExpenseService.getSettlement(user, id));
    }
}
