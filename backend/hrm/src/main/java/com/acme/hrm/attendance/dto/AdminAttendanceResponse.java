package com.acme.hrm.attendance.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record AdminAttendanceResponse(
        Long employeeId,
        String employeeName,
        String empNo,
        String epfNo,         // 🆕
        String companyName,   // 🆕
        String departmentName,// 🆕
        String branchName,
        LocalDate date,
        LocalDateTime firstIn,
        LocalDateTime lastOut,
        String totalHours,
        long lateMinutes,
        long overtimeMinutes,
        String status,
        List<AttendanceResponse> punches
) {}