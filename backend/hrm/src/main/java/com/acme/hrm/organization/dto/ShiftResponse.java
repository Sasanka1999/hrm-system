package com.acme.hrm.organization.dto;

import java.math.BigDecimal;
import java.time.LocalTime;

public record ShiftResponse(
        Long id,
        Long companyId,
        String companyName,
        String code,
        String name,
        LocalTime startTime,
        LocalTime endTime,
        int breakMinutes,
        int graceMinutes,
        BigDecimal halfDayHours,
        boolean isNightShift,
        boolean active
) {}