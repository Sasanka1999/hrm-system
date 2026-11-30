package com.acme.hrm.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record GradeRequest(
        @NotNull(message = "Company ID is required")
        Long companyId,
        @NotBlank(message = "Code is required")
        @Size(max = 30)
        String code,
        @NotBlank(message = "Name is required")
        @Size(max = 100)
        String name,
        int level,
        BigDecimal minSalary,
        BigDecimal maxSalary
) {}