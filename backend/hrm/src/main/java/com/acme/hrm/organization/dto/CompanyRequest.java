package com.acme.hrm.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
        @NotBlank(message = "Code is required")
        @Size(max = 30)
        String code,

        @NotBlank(message = "Name is required")
        @Size(max = 150)
        String name,

        String legalName,
        String registrationNo,
        String taxNo,
        String email,
        String phone,
        String logoUrl,
        String currencyCode,
        String timezone,
        Long parentCompanyId
) {}