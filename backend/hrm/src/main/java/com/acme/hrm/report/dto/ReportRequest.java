package com.acme.hrm.report.dto;

import java.time.LocalDate;
import java.util.List;

public record ReportRequest(
        String reportType,
        String category,
        LocalDate fromDate,
        LocalDate toDate,
        Long companyId,
        Long branchId,
        Long departmentId,
        List<Long> employeeIds // 🆕 තෝරාගත් සේවකයින්ගේ ID ලැයිස්තුව
) {}