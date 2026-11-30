package com.acme.hrm.leave.dto;

import jakarta.validation.constraints.NotNull;

public record LeaveSettingsRequest(
        @NotNull Long companyId,
        int annualLeaves,
        int casualLeaves,
        int sickLeaves,
        boolean saturdayHalfDay,
        boolean sundayWorking,
        // 🆕 අලුත් fields
        boolean saturdayFirstTwoOff,
        boolean saturdayLastHalfDay
) {}