package com.acme.hrm.security.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RoleRequest(
        @NotNull(message = "Company is required") Long companyId,
        @NotBlank(message = "Code is required") String code,
        @NotBlank(message = "Name is required") String name,
        String description
) {}