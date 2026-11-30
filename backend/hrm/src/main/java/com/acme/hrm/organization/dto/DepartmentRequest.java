package com.acme.hrm.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DepartmentRequest(
        @NotNull(message = "Company ID is required")
        Long companyId,
        Long branchId,
        Long parentId,
        @NotBlank(message = "Code is required")
        @Size(max = 30)
        String code,
        @NotBlank(message = "Name is required")
        @Size(max = 150)
        String name,
        String description
) {}