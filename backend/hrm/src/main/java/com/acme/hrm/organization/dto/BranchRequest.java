package com.acme.hrm.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record BranchRequest(
        @NotNull(message = "Company ID is required")
        Long companyId,
        @NotBlank(message = "Code is required")
        @Size(max = 30)
        String code,
        @NotBlank(message = "Name is required")
        @Size(max = 150)
        String name,
        String addressLine1,
        String city,
        String phone,
        String email,
        java.math.BigDecimal latitude,
        java.math.BigDecimal longitude,
        Integer geofenceRadius
) {}