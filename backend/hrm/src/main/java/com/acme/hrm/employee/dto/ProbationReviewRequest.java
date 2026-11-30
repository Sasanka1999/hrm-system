package com.acme.hrm.employee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ProbationReviewRequest(
        @NotNull(message = "Employee ID is required") Long employeeId,
        @NotNull(message = "Reviewer ID is required") Long reviewerId,
        @NotBlank(message = "Status is required") String status, // CONFIRMED, EXTENDED, TERMINATED
        Integer extensionMonths,
        String comments
) {}