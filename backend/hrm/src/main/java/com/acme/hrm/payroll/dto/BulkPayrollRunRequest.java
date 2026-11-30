package com.acme.hrm.payroll.dto;

import java.util.List;

public record BulkPayrollRunRequest(
        List<Long> employeeIds,
        int month,
        int year
) {}