package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;

public record AllowanceDetailDto(
        String name,
        BigDecimal amount,
        Integer paymentDay
) {}
