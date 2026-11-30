package com.acme.hrm.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalTime;

public record ShiftRequest(
        @NotNull(message = "Company ID is required")
        Long companyId,

        @NotBlank(message = "Code is required")
        @Size(max = 30)
        String code,

        @NotBlank(message = "Name is required")
        @Size(max = 150)
        String name,

        @NotNull(message = "Start time is required")
        LocalTime startTime,

        @NotNull(message = "End time is required")
        LocalTime endTime,

        Integer breakMinutes,
        Integer graceMinutes,
        BigDecimal halfDayHours,
        Boolean isNightShift,
        Boolean active
) {}