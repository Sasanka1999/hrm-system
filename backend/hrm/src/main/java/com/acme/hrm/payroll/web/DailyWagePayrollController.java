package com.acme.hrm.payroll.web;

import com.acme.hrm.organization.domain.Company; // 🆕 එකතු කළා
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.payroll.domain.DailyWageSetting; // 🆕 එකතු කළා
import com.acme.hrm.payroll.dto.DailyWagePreviewDto;
import com.acme.hrm.payroll.repository.DailyWageSettingRepository;
import com.acme.hrm.payroll.service.DailyWagePayrollService;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal; // 🆕 එකතු කළා
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payroll/daily-wage")
@RequiredArgsConstructor
public class DailyWagePayrollController {

    private final DailyWagePayrollService dailyWagePayrollService;
    private final DailyWageSettingRepository dailyWageSettingRepository;
    private final CompanyRepository companyRepository;

    @GetMapping("/preview")
    public ResponseEntity<?> previewPayroll(
            @RequestParam Long companyId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        try {
            return ResponseEntity.ok(dailyWagePayrollService.previewPayroll(companyId, startDate, endDate));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body("Error: " + e.getMessage());
        }
    }

    @PostMapping("/save")
    public ResponseEntity<?> savePayroll(
            @RequestParam Long companyId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestBody List<DailyWagePreviewDto> payrollData) {
        try {
            dailyWagePayrollService.savePayroll(companyId, startDate, endDate, payrollData);
            return ResponseEntity.ok(Map.of("message", "Payroll saved successfully!"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/excel/bank")
    public ResponseEntity<byte[]> downloadBankExcel(@RequestBody List<DailyWagePreviewDto> data) throws Exception {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Bank File");
            Row headerRow = sheet.createRow(0);
            String[] columns = {"EMP No", "Name", "Designation", "Bank", "Branch", "A/C No", "Net Salary"};

            CellStyle headerStyle = workbook.createCellStyle();
            Font font = workbook.createFont();
            font.setBold(true);
            headerStyle.setFont(font);
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            for (int i = 0; i < columns.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(columns[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 1;
            for (DailyWagePreviewDto dto : data) {
                if (dto.netSalary().doubleValue() <= 0) continue;

                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(dto.empNo());
                row.createCell(1).setCellValue(dto.employeeName());
                row.createCell(2).setCellValue(dto.designation());
                row.createCell(3).setCellValue(dto.bankName());
                row.createCell(4).setCellValue(dto.bankBranch());
                row.createCell(5).setCellValue(dto.accountNumber());
                row.createCell(6).setCellValue(dto.netSalary().doubleValue());
            }

            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=Bank_File.xlsx")
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(out.toByteArray());
        }
    }

    @PostMapping("/excel/epf")
    public ResponseEntity<byte[]> downloadEpfExcel(@RequestBody List<DailyWagePreviewDto> data) throws Exception {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("EPF Report");

            Row headerRow = sheet.createRow(0);
            String[] columns = {"EMP No", "Name", "Daily Rate", "Days", "Salary Before EPF", "EPF (8%)"};

            CellStyle headerStyle = workbook.createCellStyle();
            Font font = workbook.createFont();
            font.setBold(true);
            headerStyle.setFont(font);
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            for (int i = 0; i < columns.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(columns[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 1;
            double totalEpf = 0;
            for (DailyWagePreviewDto dto : data) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(dto.empNo());
                row.createCell(1).setCellValue(dto.employeeName());
                row.createCell(2).setCellValue(dto.dailyRate().doubleValue());
                row.createCell(3).setCellValue(dto.paidDays().doubleValue());
                row.createCell(4).setCellValue(dto.basicEarning().add(dto.otAmount()).doubleValue());
                row.createCell(5).setCellValue(dto.epfDeduction().doubleValue());
                totalEpf += dto.epfDeduction().doubleValue();
            }

            Row totalRow = sheet.createRow(rowIdx);
            totalRow.createCell(4).setCellValue("Total EPF:");
            totalRow.createCell(5).setCellValue(totalEpf);

            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=EPF_Report.xlsx")
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(out.toByteArray());
        }
    }

    @GetMapping("/runs")
    public ResponseEntity<?> getPastRuns(
            @RequestParam Long companyId,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        return ResponseEntity.ok(dailyWagePayrollService.getPastRuns(companyId, year, month));
    }

    @GetMapping("/runs/{runId}/payslips")
    public ResponseEntity<?> getRunPayslips(@PathVariable Long runId) {
        return ResponseEntity.ok(dailyWagePayrollService.getRunPayslips(runId));
    }

    @GetMapping("/settings/{companyId}")
    public ResponseEntity<?> getSettings(@PathVariable Long companyId) {
        DailyWageSetting setting = dailyWageSettingRepository.findByCompanyId(companyId).orElse(null);
        if (setting == null) {
            return ResponseEntity.ok(Map.of(
                    "otMultiplier", 1.50,
                    "otGraceMinutes", 20,
                    "defaultBreakMinutes", 60
            ));
        }
        return ResponseEntity.ok(Map.of(
                "otMultiplier", setting.getOtMultiplier(),
                "otGraceMinutes", setting.getOtGraceMinutes(),
                "defaultBreakMinutes", setting.getDefaultBreakMinutes()
        ));
    }

    @PostMapping("/settings/{companyId}")
    public ResponseEntity<?> saveSettings(@PathVariable Long companyId, @RequestBody Map<String, Object> payload) {
        Company company = companyRepository.findById(companyId).orElseThrow(() -> new RuntimeException("Company not found"));
        DailyWageSetting setting = dailyWageSettingRepository.findByCompanyId(companyId).orElse(new DailyWageSetting());
        setting.setCompany(company);

        if (payload.containsKey("otMultiplier")) {
            setting.setOtMultiplier(new BigDecimal(payload.get("otMultiplier").toString()));
        }
        if (payload.containsKey("otGraceMinutes")) {
            setting.setOtGraceMinutes(Integer.parseInt(payload.get("otGraceMinutes").toString()));
        }
        if (payload.containsKey("defaultBreakMinutes")) {
            setting.setDefaultBreakMinutes(Integer.parseInt(payload.get("defaultBreakMinutes").toString()));
        }

        dailyWageSettingRepository.save(setting);
        return ResponseEntity.ok(Map.of("message", "Settings saved successfully"));
    }
}