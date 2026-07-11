package com.wealthmind.controller;

import com.wealthmind.dto.ReceiptScanDto;
import com.wealthmind.service.ReceiptScanService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/receipts")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ReceiptScanController {
    
    private final ReceiptScanService receiptScanService;
    
    @PostMapping("/upload")
    public ResponseEntity<ReceiptScanDto> uploadAndScanReceipt(
            @AuthenticationPrincipal Long userId,
            @RequestParam("file") MultipartFile file) {
        try {
            ReceiptScanDto receiptScan = receiptScanService.uploadAndScanReceipt(userId, file);
            return ResponseEntity.ok(receiptScan);
        } catch (Exception e) {
            throw new RuntimeException("Failed to process receipt: " + e.getMessage(), e);
        }
    }
    
    @GetMapping
    public ResponseEntity<List<ReceiptScanDto>> getUserReceiptScans(
            @AuthenticationPrincipal Long userId) {
        List<ReceiptScanDto> receiptScans = receiptScanService.getUserReceiptScans(userId);
        return ResponseEntity.ok(receiptScans);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<ReceiptScanDto> getReceiptScan(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id) {
        ReceiptScanDto receiptScan = receiptScanService.getReceiptScan(userId, id);
        return ResponseEntity.ok(receiptScan);
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReceiptScan(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id) {
        receiptScanService.deleteReceiptScan(userId, id);
        return ResponseEntity.noContent().build();
    }
    
    @PostMapping("/{id}/link")
    public ResponseEntity<ReceiptScanDto> linkToTransaction(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id,
            @RequestParam Long transactionId) {
        ReceiptScanDto receiptScan = receiptScanService.linkToTransaction(userId, id, transactionId);
        return ResponseEntity.ok(receiptScan);
    }
}
