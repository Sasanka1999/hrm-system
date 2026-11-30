package com.acme.hrm.payroll.dto;

import java.math.BigDecimal;

public record CustomAllowanceDto(
        String allowanceName,
        BigDecimal amount,
        Integer paymentDay,
        boolean isOnHold
) {}