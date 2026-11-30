package com.acme.hrm.calendar.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public record CalendarEventRequest(
        @NotBlank(message = "Title is required") String title,
        String description,
        @NotNull(message = "Start time is required") LocalDateTime startTime,
        @NotNull(message = "End time is required") LocalDateTime endTime,
        @NotBlank(message = "Event type is required") String eventType,
        boolean isAllDay,
        Long employeeId // Null නම් Company-wide
) {}