package com.acme.hrm.payroll.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record GeneratePayrollRequest(
        @NotNull Long companyId,
        @NotNull @Min(2020) @Max(2100) Integer periodYear,
        @NotNull @Min(1) @Max(12) Integer periodMonth,
        String notes,

        // Frontend එකෙන් Edit කරපු data එවන ලිස්ට් එක (Optional)
        List<PayrollPreviewDto> payrollData,

        // 🆕 Monthly Toggles (Frontend එකෙන් එවන්නේ නැත්නම් default විදිහට true වේ)
        boolean applyLateDeductions,
        boolean applyAbsentDeductions,
        boolean applyOofDeductions,
        Integer runForPaymentDay
) {}