package com.acme.hrm.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record PunchRequest(
        @NotNull(message = "Employee ID is required") Long employeeId,
        @NotBlank(message = "Punch Type is required") String punchType, // IN හෝ OUT
        @NotNull(message = "Latitude is required") Double latitude,
        @NotNull(message = "Longitude is required") Double longitude,
        String reason
) {}