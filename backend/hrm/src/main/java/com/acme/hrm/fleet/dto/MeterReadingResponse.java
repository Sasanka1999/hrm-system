package com.acme.hrm.fleet.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MeterReadingResponse(
        Long id,
        Long employeeId,
        String employeeName,
        LocalDate readingDate,
        String readingType, // 🆕
        BigDecimal odometerValue,
        String photoUrl,
        boolean isAiVerified
) {}