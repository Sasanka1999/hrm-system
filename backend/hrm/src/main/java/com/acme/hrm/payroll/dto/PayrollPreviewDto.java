package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;
import java.util.List;

public record PayrollPreviewDto(
        Long employeeId,
        String empNo,
        String employeeName,
        BigDecimal basicSalary,

        // 🆕 HR ට Edit කරන්න පුළුවන් Fields
        BigDecimal allowances,        // මුළු අලවන්ස් (HRA + Transport + Other)
        BigDecimal overtimeAmount,    // OT එක
        BigDecimal bonus,             // අමතර ප්‍රසාද
        BigDecimal manualDeductions,  // අතින් අඩු කරන දේවල් (Custom Deductions)

        // System එකෙන් Calculate කරන ඒවා
        BigDecimal grossSalary,
        BigDecimal totalDeductions,
        BigDecimal netPay,
        boolean isSalaryOnHold,
        List<AllowanceDetailDto> allowanceDetails, // 🆕
        List<DeductionDetailDto> deductionDetails
) {}