package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;

public record DeductionDetailDto (
        String name,
        BigDecimal amount
) {}
