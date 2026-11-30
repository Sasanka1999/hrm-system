package com.acme.hrm.leave.dto;

public record LeaveSettingsResponse(
        Long id,
        Long companyId,
        int annualLeaves,
        int casualLeaves,
        int sickLeaves,
        boolean saturdayHalfDay,
        boolean sundayWorking,
        // 🆕 අලුත් fields
        boolean saturdayFirstTwoOff,
        boolean saturdayLastHalfDay
) {}