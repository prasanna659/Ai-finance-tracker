package com.wealthmind.service;

import com.wealthmind.dto.ReceiptScanDto;
import com.wealthmind.dto.ReceiptScanResult;
import com.wealthmind.entity.ReceiptScan;
import com.wealthmind.repository.ReceiptScanRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ReceiptScanService {
    
    private final ReceiptScanRepository receiptScanRepository;
    
    @Value("${receipt.upload.dir:uploads/receipts}")
    private String uploadDir;
    
    @Value("${tesseract.data.path:/usr/share/tesseract-ocr/4.00/tessdata}")
    private String tessDataPath;
    
    public ReceiptScanDto uploadAndScanReceipt(Long userId, MultipartFile file) throws IOException {
        // Create upload directory if it doesn't exist
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }
        
        // Generate unique filename
        String originalFilename = file.getOriginalFilename();
        String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        String uniqueFilename = System.currentTimeMillis() + "_" + userId + extension;
        Path filePath = uploadPath.resolve(uniqueFilename);
        
        // Save file
        Files.copy(file.getInputStream(), filePath);
        
        // Create receipt scan record
        ReceiptScan receiptScan = ReceiptScan.builder()
                .userId(userId)
                .fileName(originalFilename)
                .filePath(filePath.toString())
                .fileSize(file.getSize())
                .mimeType(file.getContentType())
                .scanStatus(ReceiptScan.ScanStatus.PENDING)
                .build();
        
        receiptScan = receiptScanRepository.save(receiptScan);
        
        // Perform OCR
        try {
            ReceiptScanResult result = performOCR(filePath.toString());
            
            receiptScan.setExtractedMerchant(result.getMerchant());
            receiptScan.setExtractedAmount(result.getAmount());
            receiptScan.setExtractedDate(result.getDate());
            receiptScan.setExtractedCategory(result.getCategory());
            receiptScan.setExtractedTax(result.getTax());
            receiptScan.setExtractedPaymentMethod(result.getPaymentMethod());
            receiptScan.setRawText(result.getRawText());
            receiptScan.setScanStatus(result.isSuccess() ? ReceiptScan.ScanStatus.PROCESSED : ReceiptScan.ScanStatus.FAILED);
            
            receiptScan = receiptScanRepository.save(receiptScan);
            
        } catch (Exception e) {
            log.error("OCR processing failed for receipt: {}", receiptScan.getId(), e);
            receiptScan.setScanStatus(ReceiptScan.ScanStatus.FAILED);
            receiptScanRepository.save(receiptScan);
        }
        
        return ReceiptScanDto.fromEntity(receiptScan);
    }
    
    private ReceiptScanResult performOCR(String imagePath) throws TesseractException {
        Tesseract tesseract = new Tesseract();
        tesseract.setDatapath(tessDataPath);
        tesseract.setLanguage("eng");
        
        String rawText = tesseract.doOCR(new File(imagePath));
        
        ReceiptScanResult result = extractReceiptData(rawText);
        result.setRawText(rawText);
        
        return result;
    }
    
    private ReceiptScanResult extractReceiptData(String text) {
        ReceiptScanResult result = new ReceiptScanResult();
        result.setSuccess(true);
        
        try {
            // Extract amount - look for patterns like $12.34, ₹1,234.56, Total: 100.00
            Pattern amountPattern = Pattern.compile(
                    "(?:[₹$€£]|Total|Amount|SUM|Pay)[:\\s]*([\\d,]+\\.?\\d*)",
                    Pattern.CASE_INSENSITIVE
            );
            Matcher amountMatcher = amountPattern.matcher(text);
            if (amountMatcher.find()) {
                String amountStr = amountMatcher.group(1).replace(",", "");
                try {
                    result.setAmount(new BigDecimal(amountStr));
                } catch (NumberFormatException e) {
                    log.warn("Could not parse amount: {}", amountStr);
                }
            }
            
            // Extract date - look for common date formats
            Pattern datePattern = Pattern.compile(
                    "\\b(\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4}|\\d{4}[/-]\\d{1,2}[/-]\\d{1,2})\\b"
            );
            Matcher dateMatcher = datePattern.matcher(text);
            if (dateMatcher.find()) {
                String dateStr = dateMatcher.group(1);
                try {
                    DateTimeFormatter formatter = DateTimeFormatter.ofPattern("[M/d/yyyy][M/d/yy][yyyy-M-d][yyyy/M/d]");
                    result.setDate(LocalDate.parse(dateStr, formatter));
                } catch (DateTimeParseException e) {
                    try {
                        // Try another format
                        DateTimeFormatter formatter2 = DateTimeFormatter.ofPattern("d/M/yyyy");
                        result.setDate(LocalDate.parse(dateStr, formatter2));
                    } catch (DateTimeParseException e2) {
                        log.warn("Could not parse date: {}", dateStr);
                    }
                }
            }
            
            // Extract merchant - usually the first few lines or capitalized words
            String[] lines = text.split("\\n");
            for (String line : lines) {
                line = line.trim();
                if (line.length() > 3 && line.length() < 50 && 
                    !line.matches(".*\\d.*") && 
                    Character.isUpperCase(line.charAt(0))) {
                    result.setMerchant(line);
                    break;
                }
            }
            
            // Extract tax
            Pattern taxPattern = Pattern.compile(
                    "(?:Tax|GST|VAT|CGST|SGST)[:\\s]*([\\d,]+\\.?\\d*)",
                    Pattern.CASE_INSENSITIVE
            );
            Matcher taxMatcher = taxPattern.matcher(text);
            if (taxMatcher.find()) {
                String taxStr = taxMatcher.group(1).replace(",", "");
                try {
                    result.setTax(new BigDecimal(taxStr));
                } catch (NumberFormatException e) {
                    log.warn("Could not parse tax: {}", taxStr);
                }
            }
            
            // Extract payment method
            if (text.toLowerCase().contains("card")) {
                result.setPaymentMethod("Card");
            } else if (text.toLowerCase().contains("cash")) {
                result.setPaymentMethod("Cash");
            } else if (text.toLowerCase().contains("upi")) {
                result.setPaymentMethod("UPI");
            } else if (text.toLowerCase().contains("net banking")) {
                result.setPaymentMethod("Net Banking");
            }
            
            // Simple category inference based on keywords
            String lowerText = text.toLowerCase();
            if (lowerText.contains("restaurant") || lowerText.contains("food") || lowerText.contains("cafe")) {
                result.setCategory("Food & Dining");
            } else if (lowerText.contains("grocery") || lowerText.contains("supermarket")) {
                result.setCategory("Groceries");
            } else if (lowerText.contains("gas") || lowerText.contains("fuel") || lowerText.contains("petrol")) {
                result.setCategory("Transportation");
            } else if (lowerText.contains("pharmacy") || lowerText.contains("medical")) {
                result.setCategory("Healthcare");
            } else if (lowerText.contains("electronics")) {
                result.setCategory("Electronics");
            } else {
                result.setCategory("Shopping");
            }
            
        } catch (Exception e) {
            log.error("Error extracting receipt data", e);
            result.setSuccess(false);
            result.setErrorMessage(e.getMessage());
        }
        
        return result;
    }
    
    @Transactional(readOnly = true)
    public ReceiptScanDto getReceiptScan(Long userId, Long scanId) {
        ReceiptScan receiptScan = receiptScanRepository.findByIdAndUserId(scanId, userId)
                .orElseThrow(() -> new RuntimeException("Receipt scan not found"));
        return ReceiptScanDto.fromEntity(receiptScan);
    }
    
    @Transactional(readOnly = true)
    public java.util.List<ReceiptScanDto> getUserReceiptScans(Long userId) {
        return receiptScanRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(ReceiptScanDto::fromEntity)
                .collect(java.util.stream.Collectors.toList());
    }
    
    public void deleteReceiptScan(Long userId, Long scanId) {
        ReceiptScan receiptScan = receiptScanRepository.findByIdAndUserId(scanId, userId)
                .orElseThrow(() -> new RuntimeException("Receipt scan not found"));
        
        // Delete file
        try {
            Files.deleteIfExists(Paths.get(receiptScan.getFilePath()));
        } catch (IOException e) {
            log.warn("Could not delete receipt file: {}", receiptScan.getFilePath(), e);
        }
        
        receiptScanRepository.delete(receiptScan);
    }
    
    public ReceiptScanDto linkToTransaction(Long userId, Long scanId, Long transactionId) {
        ReceiptScan receiptScan = receiptScanRepository.findByIdAndUserId(scanId, userId)
                .orElseThrow(() -> new RuntimeException("Receipt scan not found"));
        receiptScan.setTransactionId(transactionId);
        receiptScan = receiptScanRepository.save(receiptScan);
        return ReceiptScanDto.fromEntity(receiptScan);
    }
}
