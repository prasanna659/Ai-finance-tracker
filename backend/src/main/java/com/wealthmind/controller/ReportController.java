package com.wealthmind.controller;

import com.wealthmind.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ReportController {
    
    private final ReportService reportService;
    
    @GetMapping("/monthly/{year}/{month}/{format}")
    public ResponseEntity<byte[]> generateMonthlyReport(
            @AuthenticationPrincipal Long userId,
            @PathVariable int year,
            @PathVariable int month,
            @PathVariable String format) {
        
        try {
            byte[] reportData = reportService.generateMonthlyReport(userId, year, month, format);
            
            MediaType mediaType;
            String filename;
            
            switch (format.toLowerCase()) {
                case "pdf":
                    mediaType = MediaType.APPLICATION_PDF;
                    filename = String.format("financial_report_%d_%02d.pdf", year, month);
                    break;
                case "excel":
                    mediaType = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
                    filename = String.format("financial_report_%d_%02d.xlsx", year, month);
                    break;
                case "csv":
                    mediaType = MediaType.parseMediaType("text/csv");
                    filename = String.format("financial_report_%d_%02d.csv", year, month);
                    break;
                default:
                    throw new IllegalArgumentException("Unsupported format: " + format);
            }
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(mediaType);
            headers.setContentDispositionFormData("attachment", filename);
            
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(reportData);
                    
        } catch (IOException e) {
            throw new RuntimeException("Failed to generate report: " + e.getMessage(), e);
        }
    }
}
