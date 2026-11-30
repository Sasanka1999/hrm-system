package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PayrollRunResponse(
        Long id,
        Long companyId,
        String companyName,
        Integer periodYear,
        Integer periodMonth,
        String status,
        BigDecimal totalGross,
        BigDecimal totalDeductions,
        BigDecimal totalNet,
        Integer totalEmployees,
        String generatedBy,
        LocalDateTime generatedAt,
        String approvedBy,
        LocalDateTime approvedAt,
        String notes,
        Integer runForPaymentDay
) {}