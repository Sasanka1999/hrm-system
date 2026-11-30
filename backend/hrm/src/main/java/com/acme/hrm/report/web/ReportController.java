package com.acme.hrm.report.web;

import com.acme.hrm.report.dto.ReportRequest;
import com.acme.hrm.report.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/generate")
    public ResponseEntity<InputStreamResource> generateReport(
            @RequestParam String reportType,
            @RequestParam String category,
            @RequestParam String fromDate,
            @RequestParam String toDate,
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String employeeIds
    ) throws IOException {

        List<Long> empIdList = null;
        if (employeeIds != null && !employeeIds.trim().isEmpty()) {
            empIdList = Arrays.stream(employeeIds.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .map(Long::parseLong)
                    .collect(Collectors.toList());
        }

        ReportRequest request = new ReportRequest(
                reportType,
                category,
                LocalDate.parse(fromDate),
                LocalDate.parse(toDate),
                companyId,
                branchId,
                departmentId,
                empIdList
        );

        ByteArrayInputStream in = reportService.generateExcelReport(request);

        HttpHeaders headers = new HttpHeaders();
        headers.add("Content-Disposition", "attachment; filename=" + reportType.replace(" ", "_") + "_Report.xlsx");

        return ResponseEntity
                .ok()
                .headers(headers)
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(new InputStreamResource(in));
    }

    @GetMapping("/preview")
    public List<Map<String, String>> previewReport(
            @RequestParam String reportType,
            @RequestParam String category,
            @RequestParam String fromDate,
            @RequestParam String toDate,
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String employeeIds
    ) {
        List<Long> empIdList = null;
        if (employeeIds != null && !employeeIds.trim().isEmpty()) {
            empIdList = Arrays.stream(employeeIds.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .map(Long::parseLong)
                    .collect(Collectors.toList());
        }

        ReportRequest request = new ReportRequest(
                reportType, category, LocalDate.parse(fromDate), LocalDate.parse(toDate),
                companyId, branchId, departmentId, empIdList
        );

        return reportService.generatePreviewData(request);
    }
}