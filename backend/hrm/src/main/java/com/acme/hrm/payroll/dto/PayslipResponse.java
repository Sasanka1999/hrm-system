package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PayslipResponse(
        Long id,
        Long payrollRunId,
        Integer periodYear,
        Integer periodMonth,
        String companyName,
        Long employeeId,
        String empNo,
        String employeeName,
        String designation,
        String department,
        // Earnings
        BigDecimal basicSalary,
        BigDecimal hra,
        BigDecimal transportAllowance,
        BigDecimal otherAllowances,
        BigDecimal fuelAllowance,
        BigDecimal grossSalary,
        // Deductions
        BigDecimal epfEmployee,
        BigDecimal welfareDeduction,
        BigDecimal totalDeductions,
        // Net
        BigDecimal netPay,
        // Employer
        BigDecimal epfEmployer,
        BigDecimal etfEmployer,
        BigDecimal welfareEmployer,
        BigDecimal costToCompany,
        // Rate snapshot
        BigDecimal epfEmployeeRate,
        BigDecimal epfEmployerRate,
        BigDecimal etfEmployerRate,
        // Payment
        boolean paid,
        LocalDateTime paidAt,
        String paymentMethod,
        String paymentReference
) {}