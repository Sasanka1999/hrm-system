package com.acme.hrm.attendance.dto;

import java.time.LocalDateTime;

public record AdjustmentResponse(
        Long id,
        String employeeName,
        String empNo,
        LocalDateTime punchTime,
        String punchType,
        String reason,
        String status,
        String currentApproverName,
        LocalDateTime requestedAt
) {}