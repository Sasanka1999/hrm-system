package com.acme.hrm.leave.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record LeaveResponse(
        Long id,
        String employeeName,
        String empNo,
        String leaveType,
        LocalDate startDate,
        LocalDate endDate,
        String reason,
        String documentUrl,
        String status,
        String coverStatus,          // අලුතින්
        String coveringPersonName,   // අලුතින්
        String currentApproverName,
        String adminComment,
        LocalDateTime requestedAt
) {}