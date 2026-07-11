package com.wealthmind.dto;

import com.wealthmind.entity.ReceiptScan;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReceiptScanDto {
    private Long id;
    private Long userId;
    private String fileName;
    private String filePath;
    private Long fileSize;
    private String mimeType;
    private String extractedMerchant;
    private BigDecimal extractedAmount;
    private LocalDate extractedDate;
    private String extractedCategory;
    private BigDecimal extractedTax;
    private String extractedPaymentMethod;
    private String rawText;
    private Long transactionId;
    private ReceiptScan.ScanStatus scanStatus;
    
    public static ReceiptScanDto fromEntity(ReceiptScan receiptScan) {
        return ReceiptScanDto.builder()
                .id(receiptScan.getId())
                .userId(receiptScan.getUserId())
                .fileName(receiptScan.getFileName())
                .filePath(receiptScan.getFilePath())
                .fileSize(receiptScan.getFileSize())
                .mimeType(receiptScan.getMimeType())
                .extractedMerchant(receiptScan.getExtractedMerchant())
                .extractedAmount(receiptScan.getExtractedAmount())
                .extractedDate(receiptScan.getExtractedDate())
                .extractedCategory(receiptScan.getExtractedCategory())
                .extractedTax(receiptScan.getExtractedTax())
                .extractedPaymentMethod(receiptScan.getExtractedPaymentMethod())
                .rawText(receiptScan.getRawText())
                .transactionId(receiptScan.getTransactionId())
                .scanStatus(receiptScan.getScanStatus())
                .build();
    }
}
