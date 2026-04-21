package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.NetWorthService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/networth")
@RequiredArgsConstructor
public class NetWorthController {

    private final NetWorthService netWorthService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getHistory(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(netWorthService.getHistory(user));
    }

    @PostMapping("/assets")
    public ResponseEntity<Map<String, Object>> saveAssets(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        @SuppressWarnings("unchecked")
        Map<String, Object> assets = (Map<String, Object>) body.getOrDefault("assets", Map.of());
        @SuppressWarnings("unchecked")
        Map<String, Object> liabilities = (Map<String, Object>) body.getOrDefault("liabilities", Map.of());
        return ResponseEntity.ok(netWorthService.saveSnapshot(user, assets, liabilities));
    }
}
