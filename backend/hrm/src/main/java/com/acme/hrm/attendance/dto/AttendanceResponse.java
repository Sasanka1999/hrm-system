package com.acme.hrm.attendance.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AttendanceResponse(
        Long id,
        LocalDateTime punchTime,
        String punchType,
        String status,
        double distance,
        String reason,
        String branchName,
        BigDecimal latitude,   // 🆕
        BigDecimal longitude   // 🆕
) {}