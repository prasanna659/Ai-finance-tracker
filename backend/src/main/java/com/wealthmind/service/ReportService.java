package com.wealthmind.service;

import com.wealthmind.entity.*;
import com.wealthmind.repository.*;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.font.PdfFont;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportService {
    
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final HealthScoreRepository healthScoreRepository;
    private final UserRepository userRepository;
    
    public byte[] generateMonthlyReport(Long userId, int year, int month, String format) throws IOException {
        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();
        
        switch (format.toLowerCase()) {
            case "pdf":
                return generatePdfReport(userId, startDate, endDate);
            case "excel":
                return generateExcelReport(userId, startDate, endDate);
            case "csv":
                return generateCsvReport(userId, startDate, endDate);
            default:
                throw new IllegalArgumentException("Unsupported format: " + format);
        }
    }
    
    private byte[] generatePdfReport(Long userId, LocalDate startDate, LocalDate endDate) throws IOException {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(outputStream);
        PdfDocument pdf = new PdfDocument(writer);
        Document document = new Document(pdf);
        
        try {
            PdfFont font = PdfFontFactory.createFont(StandardFonts.HELVETICA);
            
            // Get user
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            
            // Title
            document.add(new Paragraph("Monthly Financial Report")
                    .setFont(font)
                    .setFontSize(20)
                    .setBold()
                    .setTextAlignment(TextAlignment.CENTER));
            
            document.add(new Paragraph("Period: " + startDate + " to " + endDate)
                    .setFont(font)
                    .setFontSize(12)
                    .setTextAlignment(TextAlignment.CENTER));
            
            document.add(new Paragraph("\n"));
            
            // Get data
            List<Transaction> transactions = transactionRepository.findByUserAndDateBetweenOrderByDateDesc(
                    user, startDate, endDate);
            
            // Income vs Expenses
            BigDecimal totalIncome = transactions.stream()
                    .filter(t -> t.getType() == Transaction.Type.CREDIT)
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            
            BigDecimal totalExpenses = transactions.stream()
                    .filter(t -> t.getType() == Transaction.Type.DEBIT)
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            
            BigDecimal netSavings = totalIncome.subtract(totalExpenses);
            
            // Income vs Expenses Section
            document.add(new Paragraph("Income vs Expenses")
                    .setFont(font)
                    .setFontSize(16)
                    .setBold());
            
            Table summaryTable = new Table(2);
            summaryTable.addCell(new Paragraph("Total Income").setFont(font));
            summaryTable.addCell(new Paragraph("₹" + totalIncome).setFont(font));
            summaryTable.addCell(new Paragraph("Total Expenses").setFont(font));
            summaryTable.addCell(new Paragraph("₹" + totalExpenses).setFont(font));
            summaryTable.addCell(new Paragraph("Net Savings").setFont(font));
            summaryTable.addCell(new Paragraph("₹" + netSavings).setFont(font));
            
            document.add(summaryTable);
            document.add(new Paragraph("\n"));
            
            // Transactions Section
            document.add(new Paragraph("Transactions")
                    .setFont(font)
                    .setFontSize(16)
                    .setBold());
            
            Table transactionTable = new Table(5);
            transactionTable.addCell(new Paragraph("Date").setFont(font).setBold());
            transactionTable.addCell(new Paragraph("Description").setFont(font).setBold());
            transactionTable.addCell(new Paragraph("Category").setFont(font).setBold());
            transactionTable.addCell(new Paragraph("Type").setFont(font).setBold());
            transactionTable.addCell(new Paragraph("Amount").setFont(font).setBold());
            
            for (Transaction transaction : transactions) {
                transactionTable.addCell(new Paragraph(transaction.getDate().toString()).setFont(font));
                transactionTable.addCell(new Paragraph(transaction.getMerchant()).setFont(font));
                transactionTable.addCell(new Paragraph(transaction.getCategory() != null ? transaction.getCategory() : "Uncategorized").setFont(font));
                transactionTable.addCell(new Paragraph(transaction.getType().toString()).setFont(font));
                transactionTable.addCell(new Paragraph("₹" + transaction.getAmount()).setFont(font));
            }
            
            document.add(transactionTable);
            document.add(new Paragraph("\n"));
            
            // Budget Performance
            List<Budget> budgets = budgetRepository.findByUser(user);
            if (!budgets.isEmpty()) {
                document.add(new Paragraph("Budget Performance")
                        .setFont(font)
                        .setFontSize(16)
                        .setBold());
                
                Table budgetTable = new Table(4);
                budgetTable.addCell(new Paragraph("Category").setFont(font).setBold());
                budgetTable.addCell(new Paragraph("Budget").setFont(font).setBold());
                budgetTable.addCell(new Paragraph("Spent").setFont(font).setBold());
                budgetTable.addCell(new Paragraph("Remaining").setFont(font).setBold());
                
                for (Budget budget : budgets) {
                    BigDecimal spent = transactions.stream()
                            .filter(t -> t.getType() == Transaction.Type.DEBIT)
                            .filter(t -> budget.getCategory() != null && budget.getCategory().equals(t.getCategory()))
                            .map(Transaction::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    
                    BigDecimal remaining = budget.getMonthlyLimit().subtract(spent);
                    
                    budgetTable.addCell(new Paragraph(budget.getCategory()).setFont(font));
                    budgetTable.addCell(new Paragraph("₹" + budget.getMonthlyLimit()).setFont(font));
                    budgetTable.addCell(new Paragraph("₹" + spent).setFont(font));
                    budgetTable.addCell(new Paragraph("₹" + remaining).setFont(font));
                }
                
                document.add(budgetTable);
                document.add(new Paragraph("\n"));
            }
            
            // Financial Health Score
            HealthScore healthScore = healthScoreRepository.findTopByUserOrderBySnapshotDateDesc(user)
                    .orElse(null);
            if (healthScore != null) {
                document.add(new Paragraph("Financial Health Score: " + healthScore.getOverallScore() + "/100")
                        .setFont(font)
                        .setFontSize(16)
                        .setBold());
                document.add(new Paragraph("\n"));
            }
            
            document.close();
            
        } catch (Exception e) {
            log.error("Error generating PDF report", e);
            throw new IOException("Failed to generate PDF report", e);
        }
        
        return outputStream.toByteArray();
    }
    
    private byte[] generateExcelReport(Long userId, LocalDate startDate, LocalDate endDate) throws IOException {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
            
            // Get user
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            
            // Create styles
            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);
            
            CellStyle currencyStyle = workbook.createCellStyle();
            DataFormat currencyFormat = workbook.createDataFormat();
            currencyStyle.setDataFormat(currencyFormat.getFormat("₹#,##0.00"));
            
            // Summary Sheet
            Sheet summarySheet = workbook.createSheet("Summary");
            
            Row titleRow = summarySheet.createRow(0);
            Cell titleCell = titleRow.createCell(0);
            titleCell.setCellValue("Monthly Financial Report");
            titleCell.setCellStyle(headerStyle);
            
            Row periodRow = summarySheet.createRow(1);
            periodRow.createCell(0).setCellValue("Period: " + startDate + " to " + endDate);
            
            // Get data
            List<Transaction> transactions = transactionRepository.findByUserAndDateBetweenOrderByDateDesc(
                    user, startDate, endDate);
            
            BigDecimal totalIncome = transactions.stream()
                    .filter(t -> t.getType() == Transaction.Type.CREDIT)
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            
            BigDecimal totalExpenses = transactions.stream()
                    .filter(t -> t.getType() == Transaction.Type.DEBIT)
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            
            // Summary data
            int rowNum = 3;
            Row incomeRow = summarySheet.createRow(rowNum++);
            incomeRow.createCell(0).setCellValue("Total Income");
            incomeRow.createCell(1).setCellValue(totalIncome.doubleValue());
            
            Row expenseRow = summarySheet.createRow(rowNum++);
            expenseRow.createCell(0).setCellValue("Total Expenses");
            expenseRow.createCell(1).setCellValue(totalExpenses.doubleValue());
            
            Row savingsRow = summarySheet.createRow(rowNum++);
            savingsRow.createCell(0).setCellValue("Net Savings");
            savingsRow.createCell(1).setCellValue(totalIncome.subtract(totalExpenses).doubleValue());
            
            // Transactions Sheet
            Sheet transactionsSheet = workbook.createSheet("Transactions");
            
            Row headerRow = transactionsSheet.createRow(0);
            String[] headers = {"Date", "Merchant", "Category", "Type", "Amount"};
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }
            
            rowNum = 1;
            for (Transaction transaction : transactions) {
                Row row = transactionsSheet.createRow(rowNum++);
                row.createCell(0).setCellValue(transaction.getDate().toString());
                row.createCell(1).setCellValue(transaction.getMerchant());
                row.createCell(2).setCellValue(transaction.getCategory() != null ? transaction.getCategory() : "Uncategorized");
                row.createCell(3).setCellValue(transaction.getType().toString());
                row.createCell(4).setCellValue(transaction.getAmount().doubleValue());
            }
            
            // Budget Sheet
            List<Budget> budgets = budgetRepository.findByUser(user);
            if (!budgets.isEmpty()) {
                Sheet budgetSheet = workbook.createSheet("Budgets");
                
                Row budgetHeaderRow = budgetSheet.createRow(0);
                String[] budgetHeaders = {"Category", "Budget Amount", "Spent", "Remaining", "Status"};
                for (int i = 0; i < budgetHeaders.length; i++) {
                    Cell cell = budgetHeaderRow.createCell(i);
                    cell.setCellValue(budgetHeaders[i]);
                    cell.setCellStyle(headerStyle);
                }
                
                int budgetRowNum = 1;
                for (Budget budget : budgets) {
                    BigDecimal spent = transactions.stream()
                            .filter(t -> t.getType() == Transaction.Type.DEBIT)
                            .filter(t -> budget.getCategory() != null && budget.getCategory().equals(t.getCategory()))
                            .map(Transaction::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    
                    BigDecimal remaining = budget.getMonthlyLimit().subtract(spent);
                    String status = remaining.compareTo(BigDecimal.ZERO) >= 0 ? "On Track" : "Over Budget";
                    
                    Row row = budgetSheet.createRow(budgetRowNum++);
                    row.createCell(0).setCellValue(budget.getCategory());
                    row.createCell(1).setCellValue(budget.getMonthlyLimit().doubleValue());
                    row.createCell(2).setCellValue(spent.doubleValue());
                    row.createCell(3).setCellValue(remaining.doubleValue());
                    row.createCell(4).setCellValue(status);
                }
            }
            
            workbook.write(outputStream);
            return outputStream.toByteArray();
            
        } catch (Exception e) {
            log.error("Error generating Excel report", e);
            throw new IOException("Failed to generate Excel report", e);
        }
    }
    
    private byte[] generateCsvReport(Long userId, LocalDate startDate, LocalDate endDate) throws IOException {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        
        try {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            
            List<Transaction> transactions = transactionRepository.findByUserAndDateBetweenOrderByDateDesc(
                    user, startDate, endDate);
            
            try (CSVPrinter printer = new CSVPrinter(
                    new java.io.OutputStreamWriter(outputStream),
                    CSVFormat.DEFAULT.withHeader("Date", "Merchant", "Category", "Type", "Amount"))) {
                
                for (Transaction transaction : transactions) {
                    printer.printRecord(
                            transaction.getDate(),
                            transaction.getMerchant(),
                            transaction.getCategory() != null ? transaction.getCategory() : "Uncategorized",
                            transaction.getType(),
                            transaction.getAmount()
                    );
                }
                
                printer.flush();
            }
            
        } catch (Exception e) {
            log.error("Error generating CSV report", e);
            throw new IOException("Failed to generate CSV report", e);
        }
        
        return outputStream.toByteArray();
    }
}
