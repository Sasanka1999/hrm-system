package com.acme.hrm.payroll.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.payroll.domain.Payslip;
import com.acme.hrm.payroll.domain.PayrollRun;
import com.acme.hrm.payroll.repository.PayrollRunRepository;
import com.acme.hrm.payroll.repository.PayslipRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.text.SimpleDateFormat;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BankFileService {

    private final PayrollRunRepository runRepo;
    private final PayslipRepository payslipRepo;

    @Transactional(readOnly = true)
    public byte[] generateBankExcel(Long runId) throws IOException {
        PayrollRun run = runRepo.findById(runId)
                .orElseThrow(() -> new RuntimeException("Payroll run not found"));

        List<Payslip> payslips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId);

        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet("Bank Transfer");

            // --- Styles ---
            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            // --- Title / Header Info ---
            Row titleRow = sheet.createRow(0);
            Cell titleCell = titleRow.createCell(0);
            titleCell.setCellValue(run.getCompany().getName() + " - Salary Bank Transfer");
            titleCell.setCellStyle(headerStyle);

            Row periodRow = sheet.createRow(1);
            periodRow.createCell(0).setCellValue("Period: " + run.getPeriodMonth() + "/" + run.getPeriodYear());
            periodRow.createCell(1).setCellValue("Generated Date: " + new SimpleDateFormat("yyyy-MM-dd HH:mm").format(new java.util.Date()));

            // --- Table Headers ---
            Row headerRow = sheet.createRow(3);
            String[] columns = {
                    "No", "Employee No", "Employee Name", "Bank Name",
                    "Branch", "Account No", "Account Holder", "Net Pay (LKR)"
            };
            for (int i = 0; i < columns.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(columns[i]);
                cell.setCellStyle(headerStyle);
            }

            // --- Data Rows ---
            int rowIdx = 4;
            int count = 1;
            BigDecimal totalNetPay = BigDecimal.ZERO;

            for (Payslip ps : payslips) {
                Employee emp = ps.getEmployee();
                String bankName = "-";
                String branchName = "-";
                String accNo = "-";
                String accHolder = "-";

                // Employee ගේ පළවෙනි බැංකු ගිණුම ගන්නවා
                if (emp.getBankDetails() != null && !emp.getBankDetails().isEmpty()) {
                    var bank = emp.getBankDetails().get(0);
                    bankName = bank.getBankName();
                    branchName = bank.getBranchName();
                    accNo = bank.getAccountNumber();
                    accHolder = bank.getAccountHolderName();
                }

                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(count++);
                row.createCell(1).setCellValue(ps.getEmpNo());
                row.createCell(2).setCellValue(ps.getEmployeeName());
                row.createCell(3).setCellValue(bankName);
                row.createCell(4).setCellValue(branchName);
                row.createCell(5).setCellValue(accNo);
                row.createCell(6).setCellValue(accHolder);
                row.createCell(7).setCellValue(ps.getNetPay().doubleValue());

                totalNetPay = totalNetPay.add(ps.getNetPay());
            }

            // --- Total Row ---
            Row totalRow = sheet.createRow(rowIdx + 1);
            Cell totalLabelCell = totalRow.createCell(6);
            totalLabelCell.setCellValue("TOTAL:");
            totalLabelCell.setCellStyle(headerStyle);

            Cell totalValueCell = totalRow.createCell(7);
            totalValueCell.setCellValue(totalNetPay.doubleValue());
            totalValueCell.setCellStyle(headerStyle);

            // Auto-size columns
            for (int i = 0; i < columns.length; i++) {
                sheet.autoSizeColumn(i);
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }

    @Transactional(readOnly = true)
    public byte[] generateEpfExcel(Long runId) throws IOException {
        return generateStatutoryExcel(runId, "EPF Report", new String[]{"No", "Emp No", "Name", "EPF No", "Basic Salary", "Employee (8%)", "Employer (12%)", "Total EPF"});
    }

    @Transactional(readOnly = true)
    public byte[] generateEtfExcel(Long runId) throws IOException {
        return generateStatutoryExcel(runId, "ETF Report", new String[]{"No", "Emp No", "Name", "ETF No", "Basic Salary", "Employer (3%)"});
    }

    @Transactional(readOnly = true)
    public byte[] generateWelfareExcel(Long runId) throws IOException {
        return generateStatutoryExcel(runId, "Welfare Report", new String[]{"No", "Emp No", "Name", "Basic Salary", "Employee Deduction", "Employer Contribution"});
    }

    // Helper method for all three
    private byte[] generateStatutoryExcel(Long runId, String title, String[] columns) throws IOException {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Run not found"));
        List<Payslip> payslips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet(title);
            CellStyle headerStyle = workbook.createCellStyle();
            Font font = workbook.createFont();
            font.setBold(true);
            headerStyle.setFont(font);

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < columns.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(columns[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 1;
            for (Payslip ps : payslips) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(rowIdx - 1);
                row.createCell(1).setCellValue(ps.getEmpNo());
                row.createCell(2).setCellValue(ps.getEmployeeName());

                // මේක ඇතුලේ අදාළ අගයන් දාන්න (ps.getBasicSalary(), ps.getEpfEmployee() වගේ)
                if (title.contains("EPF")) {
                    row.createCell(3).setCellValue(ps.getEmployee().getEpfNo() != null ? ps.getEmployee().getEpfNo() : "-");
                    row.createCell(4).setCellValue(ps.getBasicSalary().doubleValue());
                    row.createCell(5).setCellValue(ps.getEpfEmployee().doubleValue());
                    row.createCell(6).setCellValue(ps.getEpfEmployer().doubleValue());
                    row.createCell(7).setCellValue(ps.getEpfEmployee().add(ps.getEpfEmployer()).doubleValue());
                } else if (title.contains("ETF")) {
                    row.createCell(3).setCellValue(ps.getEmployee().getEtfNo() != null ? ps.getEmployee().getEtfNo() : "-");
                    row.createCell(4).setCellValue(ps.getBasicSalary().doubleValue());
                    row.createCell(5).setCellValue(ps.getEtfEmployer().doubleValue());
                } else if (title.contains("Welfare")) {
                    row.createCell(3).setCellValue(ps.getBasicSalary().doubleValue());
                    row.createCell(4).setCellValue(ps.getWelfareDeduction().doubleValue());
                    row.createCell(5).setCellValue(ps.getWelfareEmployer().doubleValue());
                }
            }
            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out);
            return out.toByteArray();
        }
    }
}