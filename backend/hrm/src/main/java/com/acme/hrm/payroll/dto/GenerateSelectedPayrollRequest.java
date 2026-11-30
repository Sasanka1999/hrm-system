package com.acme.hrm.payroll.dto;

import java.util.List;

public record GenerateSelectedPayrollRequest(
        Long companyId,
        Integer periodYear,
        Integer periodMonth,
        Integer runForPaymentDay,
        List<Long> employeeIds,
        boolean applyLateDeductions,
        boolean applyAbsentDeductions,
        boolean applyOofDeductions
) {}