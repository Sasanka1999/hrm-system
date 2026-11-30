package com.acme.hrm.employee.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record DocumentResponse(
        Long id,
        Long employeeId,
        String employeeName,
        String empNo,
        String documentType,
        String documentName,
        String fileUrl,
        String fileName,
        Long fileSize,
        String contentType,
        LocalDate expiryDate,
        boolean verified,
        String verifiedBy,
        LocalDateTime verifiedAt,
        String notes,
        LocalDateTime createdAt
) {}