package com.acme.hrm.leave.dto;

import jakarta.validation.constraints.NotNull;

public record LeaveSettingsRequest(
        @NotNull Long companyId,
        int annualLeaves,
        int casualLeaves,
        int sickLeaves,
        Boolean saturdayHalfDay,
        Boolean sundayWorking,
        Boolean saturdayFirstTwoOff,
        Boolean saturdayLastHalfDay
) {}
