package com.acme.hrm.payroll.dto;
import java.math.BigDecimal;
public record CustomDeductionRequest(
        String reason, BigDecimal amount, Integer targetMonth, Integer targetYear
) {}