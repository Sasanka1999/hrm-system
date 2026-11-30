package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SalaryStructureResponse(
        Long id,
        Long employeeId,
        String employeeName,
        String empNo,
        BigDecimal basicSalary,
        BigDecimal hra,
        BigDecimal transportAllowance,
        BigDecimal otherAllowances,
        boolean otEligible,             // 🆕
        boolean isSalaryOnHold,         // 🆕
        boolean isFuelAllowanceOnHold,
        List<CustomAllowanceDto> customAllowances, // 🆕
        // Company-level rates (read-only)
        BigDecimal epfEmployeeRate,
        BigDecimal epfEmployerRate,
        BigDecimal etfEmployerRate,
        BigDecimal welfareDeduction,
        BigDecimal welfareEmployerContribution,
        // Calculated
        BigDecimal grossSalary,
        BigDecimal epfEmployee,
        BigDecimal epfEmployer,
        BigDecimal etfEmployer,
        BigDecimal netPay,
        BigDecimal costToCompany,
        LocalDate effectiveFrom,
        String notes
) {}