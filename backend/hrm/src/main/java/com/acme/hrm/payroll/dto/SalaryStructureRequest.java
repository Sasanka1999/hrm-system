package com.acme.hrm.payroll.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SalaryStructureRequest(
        @NotNull @DecimalMin("0.01") BigDecimal basicSalary,
        BigDecimal hra,
        BigDecimal transportAllowance,
        BigDecimal otherAllowances,
        boolean otEligible,           // 🆕
        boolean isSalaryOnHold,       // 🆕
        boolean isFuelAllowanceOnHold,
        List<CustomAllowanceDto> customAllowances, // 🆕
        @NotNull LocalDate effectiveFrom,
        String notes
) {}