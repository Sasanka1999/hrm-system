package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;
import java.util.List;

public record PayrollSettingsResponse(
        Long id,
        Long companyId,
        String companyName,
        BigDecimal epfEmployeeRate,
        BigDecimal epfEmployerRate,
        BigDecimal etfEmployerRate,
        BigDecimal welfareDeduction,
        BigDecimal welfareEmployerContribution,
        BigDecimal otMultiplier,
        BigDecimal otDivisor,
        Integer otGracePeriodMinutes,
        Integer lateFreeDaysPerMonth,
        String lateDeductionType,
        BigDecimal lateFixedAmount,
        BigDecimal absentDivisor,
        Integer salaryPaymentDay,
        Integer attendanceCutoffDay,
        Integer payrollProcessingDay,
        // 🆕 Fuel (Payment Day නෑ)
        BigDecimal petrolPrice,
        BigDecimal dieselPrice,
        Integer fuelPaymentDay, // (null allowed)
        List<WelfareTierDto> welfareTiers,
        boolean exists
) {}