package com.acme.hrm.employee.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ProbationReviewResponse(
        Long id,
        Long employeeId,
        String employeeName,
        String empNo,
        Long reviewerId,
        String reviewerName,
        LocalDate reviewDate,
        String status,
        Integer extensionMonths,
        String comments,
        LocalDateTime createdAt
) {}