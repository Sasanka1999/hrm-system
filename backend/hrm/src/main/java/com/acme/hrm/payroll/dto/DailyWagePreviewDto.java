package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;

public record DailyWagePreviewDto(
        Long employeeId,
        String empNo,
        String employeeName,
        String designation,
        String bankName,
        String bankBranch,
        String accountNumber,
        int presentDays,       // 🆕 පැමිණි දවස් ගණන (Transport සඳහා)
        BigDecimal paidDays,   // 🆕 ගෙවිය යුතු දවස් ගණන (0.5, 0.75, 1.0 - Basic සඳහා)
        BigDecimal hoursWorked,
        BigDecimal shiftHours,
        BigDecimal dailyRate,
        BigDecimal basicEarning,
        BigDecimal otHours,
        BigDecimal otAmount,
        BigDecimal transportAllowance,
        BigDecimal epfDeduction,
        BigDecimal netSalary
) {}