package com.acme.hrm.payroll.dto;
import java.math.BigDecimal;
public record WelfareTierDto(
        BigDecimal minSalary,
        BigDecimal maxSalary,
        BigDecimal employeeRate,
        BigDecimal employerRate
) {}