package com.acme.hrm.employee.dto;

import com.acme.hrm.employee.domain.MovementType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EmployeeMovementRequest(
        @NotNull(message = "Movement type is required") MovementType movementType,
        Long newBranchId,
        Long newDepartmentId,
        Long newDesignationId,
        Long newGradeId,
        BigDecimal newBasicSalary,
        @NotNull(message = "Effective date is required") LocalDate effectiveDate,
        @NotBlank(message = "Reason is required") String reason,
        String notes
) {}