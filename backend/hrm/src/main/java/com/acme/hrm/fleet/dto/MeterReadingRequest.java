package com.acme.hrm.fleet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MeterReadingRequest(
        @NotNull LocalDate readingDate,
        @NotNull BigDecimal odometerValue,
        @NotBlank String readingType, // 🆕 START හෝ END
        String photoUrl
) {}