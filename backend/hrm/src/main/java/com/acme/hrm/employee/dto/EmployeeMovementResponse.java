package com.acme.hrm.employee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record EmployeeMovementResponse(
        Long id,
        Long employeeId,
        String employeeName,
        String empNo,
        Long companyId,
        String movementType,
        String status,

        // Old
        Long oldBranchId, String oldBranchName,
        Long oldDepartmentId, String oldDepartmentName,
        Long oldDesignationId, String oldDesignationName,
        Long oldGradeId, String oldGradeName,
        BigDecimal oldBasicSalary,

        // New
        Long newBranchId, String newBranchName,
        Long newDepartmentId, String newDepartmentName,
        Long newDesignationId, String newDesignationName,
        Long newGradeId, String newGradeName,
        BigDecimal newBasicSalary,

        // Meta
        LocalDate effectiveDate,
        String reason,
        String notes,
        Long requestedByUserId,
        LocalDateTime requestedAt,
        Long approvedByUserId,
        LocalDateTime approvedAt,
        LocalDateTime rejectedAt,
        String rejectionReason,
        LocalDateTime appliedAt,
        LocalDateTime createdAt
) {}