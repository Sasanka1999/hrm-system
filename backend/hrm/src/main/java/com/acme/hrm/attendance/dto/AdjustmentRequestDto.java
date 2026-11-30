package com.acme.hrm.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public record AdjustmentRequestDto(
        @NotNull Long employeeId,
        @NotNull LocalDateTime punchTime,
        @NotBlank String punchType,
        @NotBlank String reason
) {}