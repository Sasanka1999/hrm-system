package com.acme.hrm.leave.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;

public record LeaveRequestDto(
        @NotNull Long employeeId,
        @NotBlank String leaveType,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        LocalTime startTime,  // 🆕
        LocalTime endTime,    // 🆕
        @NotBlank String reason,
        String documentUrl,
        Long coveringPersonId // අලුතින් එකතු කළා
) {}