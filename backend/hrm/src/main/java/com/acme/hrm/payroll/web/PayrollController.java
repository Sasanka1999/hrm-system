package com.acme.hrm.payroll.web;

import com.acme.hrm.payroll.dto.GeneratePayrollRequest;
import com.acme.hrm.payroll.dto.GenerateSelectedPayrollRequest;
import com.acme.hrm.payroll.dto.PayrollRunResponse;
import com.acme.hrm.payroll.dto.PayslipResponse;
import com.acme.hrm.payroll.dto.PayrollPreviewDto;
import com.acme.hrm.payroll.service.BankFileService;
import com.acme.hrm.payroll.service.PayrollRunService;
import com.acme.hrm.payroll.service.PayslipPdfService;
import com.acme.hrm.payroll.service.PayslipService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payroll")
@RequiredArgsConstructor
public class PayrollController {

    private final PayrollRunService runService;
    private final PayslipService payslipService;
    private final BankFileService bankFileService;
    private final PayslipPdfService payslipPdfService;
    private final PayrollRunService payrollRunService;

    // ===== Payroll Runs =====
    @GetMapping("/runs")
    public List<PayrollRunResponse> getAllRuns() {
        return runService.getAll();
    }

    @GetMapping("/preview")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'HR_EXECUTIVE')")
    public List<PayrollPreviewDto> getPreview(
            @RequestParam Long companyId,
            @RequestParam Integer year,
            @RequestParam Integer month,
            @RequestParam(required = false) Integer runForPaymentDay,
            @RequestParam(required = false) Boolean applyLateDeductions,
            @RequestParam(required = false) Boolean applyAbsentDeductions,
            @RequestParam(required = false) Boolean applyOofDeductions) {

        // 🆕 runForPaymentDay null නම් 0 කරන්න
        Integer finalRunDay = (runForPaymentDay != null) ? runForPaymentDay : 0;

        return payrollRunService.getPreviewData(companyId, year, month, finalRunDay,
                applyLateDeductions, applyAbsentDeductions, applyOofDeductions);
    }

    @PostMapping("/runs/generate")
    public PayrollRunResponse generate(@Valid @RequestBody GeneratePayrollRequest req) {
        return runService.generate(req);
    }

    // ================================================================
    // 1. HOLD එක අයින් කරන API Endpoint එක
    // ================================================================
    @PutMapping("/salary-structure/{structureId}/remove-hold")
    public ResponseEntity<String> removeSalaryHold(@PathVariable Long structureId) {
        runService.removeSalaryHold(structureId);
        return ResponseEntity.ok("Salary hold removed successfully.");
    }

    // ================================================================
    // 2. HOLD අයින් කරපු කිහිප දෙනෙක්ට PAYROLL RUN කරන API Endpoint එක
    // ================================================================
    @PostMapping("/runs/generate-selected")
    public PayrollRunResponse generateSelected(@Valid @RequestBody GenerateSelectedPayrollRequest req) {
        return runService.generateForSelectedEmployees(req);
    }

    @PutMapping("/runs/{id}/approve")
    public PayrollRunResponse approve(@PathVariable Long id) {
        return runService.approve(id);
    }

    @PutMapping("/runs/{id}/mark-paid")
    public PayrollRunResponse markPaid(@PathVariable Long id) {
        return runService.markPaid(id);
    }

    @DeleteMapping("/runs/{id}")
    public void deleteRun(@PathVariable Long id) {
        runService.delete(id);
    }

    // ===== Payslips =====
    @GetMapping("/runs/{runId}/payslips")
    public List<PayslipResponse> getPayslipsByRun(@PathVariable Long runId) {
        return payslipService.getByPayrollRun(runId);
    }

    @GetMapping("/payslips/{id}")
    public PayslipResponse getPayslip(@PathVariable Long id) {
        return payslipService.getById(id);
    }

    @GetMapping("/my-payslips")
    public List<PayslipResponse> getMyPayslips() {
        return payslipService.getMyPayslips();
    }

    // ===== Payslip PDF — Download (attachment) =====
    @GetMapping("/payslips/{id}/pdf")
    public ResponseEntity<byte[]> downloadPayslipPdf(@PathVariable Long id) {
        PayslipResponse payslip = payslipService.getById(id);
        byte[] pdf = payslipPdfService.generatePayslipPdf(id);

        String filename = buildPdfFilename(payslip);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(filename)
                .build());
        headers.setContentLength(pdf.length);

        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    // ===== Payslip PDF — Preview (inline, opens in browser tab) =====
    @GetMapping("/payslips/{id}/pdf/preview")
    public ResponseEntity<byte[]> previewPayslipPdf(@PathVariable Long id) {
        PayslipResponse payslip = payslipService.getById(id);
        byte[] pdf = payslipPdfService.generatePayslipPdf(id);

        String filename = buildPdfFilename(payslip);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.inline()
                .filename(filename)
                .build());
        headers.setContentLength(pdf.length);

        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    // ===== Bank File Download =====
    @GetMapping("/runs/{id}/bank-file")
    public ResponseEntity<byte[]> downloadBankFile(@PathVariable Long id) throws Exception {
        byte[] excelData = bankFileService.generateBankExcel(id);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDispositionFormData("attachment", "Bank_File_" + id + ".xlsx");

        return ResponseEntity.ok()
                .headers(headers)
                .body(excelData);
    }

    @GetMapping("/runs/{id}/epf-excel")
    public ResponseEntity<byte[]> downloadEpf(@PathVariable Long id) throws Exception {
        byte[] data = bankFileService.generateEpfExcel(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=EPF_Report.xlsx")
                .body(data);
    }

    @GetMapping("/runs/{id}/etf-excel")
    public ResponseEntity<byte[]> downloadEtf(@PathVariable Long id) throws Exception {
        byte[] data = bankFileService.generateEtfExcel(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=ETF_Report.xlsx")
                .body(data);
    }

    @GetMapping("/runs/{id}/welfare-excel")
    public ResponseEntity<byte[]> downloadWelfare(@PathVariable Long id) throws Exception {
        byte[] data = bankFileService.generateWelfareExcel(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=Welfare_Report.xlsx")
                .body(data);
    }

    // ===== Helper =====
    private static final String[] MONTHS = {
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
    };

    private String buildPdfFilename(PayslipResponse p) {
        int idx = Math.max(0, Math.min(11, p.periodMonth() - 1));
        String safeEmpNo = p.empNo() != null ? p.empNo().replaceAll("[^A-Za-z0-9_-]", "_") : "EMP";
        return String.format("Payslip_%s_%d_%s.pdf", MONTHS[idx], p.periodYear(), safeEmpNo);
    }

    // ===== OT Excel Report =====
    @GetMapping("/runs/{id}/ot-excel")
    public ResponseEntity<byte[]> downloadOtReport(@PathVariable Long id) throws Exception {
        byte[] data = runService.generateOtExcel(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDispositionFormData("attachment", "OT_Report_" + id + ".xlsx");
        return ResponseEntity.ok().headers(headers).body(data);
    }

    // ===== Late Deduction Report =====
    @GetMapping("/runs/{id}/late-excel")
    public ResponseEntity<byte[]> downloadLateReport(@PathVariable Long id) throws Exception {
        byte[] data = runService.generateLateExcel(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDispositionFormData("attachment", "Late_Report_" + id + ".xlsx");
        return ResponseEntity.ok().headers(headers).body(data);
    }

    // ===== Absent Deduction Report =====
    @GetMapping("/runs/{id}/absent-excel")
    public ResponseEntity<byte[]> downloadAbsentReport(@PathVariable Long id) throws Exception {
        byte[] data = runService.generateAbsentExcel(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDispositionFormData("attachment", "Absent_Report_" + id + ".xlsx");
        return ResponseEntity.ok().headers(headers).body(data);
    }

    // ===== Out of Fence (OOF) Deduction Report =====
    @GetMapping("/runs/{id}/oof-excel")
    public ResponseEntity<byte[]> downloadOofReport(@PathVariable Long id) throws Exception {
        byte[] data = runService.generateOofExcel(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDispositionFormData("attachment", "OOF_Report_" + id + ".xlsx");
        return ResponseEntity.ok().headers(headers).body(data);
    }
}