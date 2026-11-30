package com.acme.hrm.attendance.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record DailyAttendanceResponse(
        LocalDate date,
        String dayName,           // MONDAY, TUESDAY...
        String dayStatus,         // PRESENT, ABSENT, HOLIDAY, HALF_DAY, WEEKEND, LEAVE, FUTURE, NO_PUNCH
        String statusNote,        // "Poya Day", "Approved Annual Leave" වගේ
        LocalDateTime firstInTime,
        LocalDateTime lastOutTime,
        String totalHours,
        long lateMinutes,
        long overtimeMinutes,
        List<AttendanceResponse> punches
) {}