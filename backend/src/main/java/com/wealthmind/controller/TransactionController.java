package com.wealthmind.controller;

import com.wealthmind.dto.TransactionDto;
import com.wealthmind.entity.Transaction;
import com.wealthmind.entity.User;
import com.wealthmind.service.TransactionService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<Page<TransactionDto>> getTransactions(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(transactionService.getTransactions(user, page, size));
    }

    @GetMapping("/filter")
    public ResponseEntity<List<TransactionDto>> filterTransactions(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
        @RequestParam(required = false) String category) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        LocalDate f = from != null ? from : LocalDate.now().minusMonths(1);
        LocalDate t = to != null ? to : LocalDate.now();
        return ResponseEntity.ok(transactionService.getTransactionsByDateRange(user, f, t, category));
    }

    @GetMapping("/pending-review")
    public ResponseEntity<List<TransactionDto>> getPendingReview(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(transactionService.getPendingReview(user));
    }

    @GetMapping("/anomalies")
    public ResponseEntity<List<TransactionDto>> getAnomalies(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(transactionService.getAnomalies(user));
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadCsv(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "bankFormat", defaultValue = "GENERIC") String bankFormat) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(transactionService.uploadCsv(user, file, bankFormat));
    }

    @PatchMapping("/{id}/category")
    public ResponseEntity<TransactionDto> updateCategory(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id,
        @RequestBody Map<String, String> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(transactionService.updateCategory(user, id, body.get("category")));
    }

    @PatchMapping("/{id}/mood")
    public ResponseEntity<TransactionDto> updateMood(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id,
        @RequestBody Map<String, String> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        Transaction.MoodTag mood = Transaction.MoodTag.valueOf(body.get("moodTag").toUpperCase());
        return ResponseEntity.ok(transactionService.updateMoodTag(user, id, mood));
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        LocalDate f = from != null ? from : LocalDate.now().withDayOfMonth(1);
        LocalDate t = to != null ? to : LocalDate.now();
        return ResponseEntity.ok(transactionService.getSpendingSummary(user, f, t));
    }
}
