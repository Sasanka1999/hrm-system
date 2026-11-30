package com.acme.hrm.leave.dto;

public record LeaveBalanceResponse(
        String leaveType,
        Double totalDays,
        Double usedDays,
        Double remainingDays
) {}