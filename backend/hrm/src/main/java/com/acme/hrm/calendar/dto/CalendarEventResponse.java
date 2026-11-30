package com.acme.hrm.calendar.dto;

import java.time.LocalDateTime;

public record CalendarEventResponse(
        Long id,
        String title,
        String description,
        LocalDateTime startTime,
        LocalDateTime endTime,
        String eventType,
        boolean isAllDay,
        boolean isCompleted,
        Long employeeId,
        String employeeName
) {}