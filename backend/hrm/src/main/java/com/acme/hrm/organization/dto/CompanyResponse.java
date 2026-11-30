package com.acme.hrm.organization.dto;

import java.time.LocalDateTime;

public record CompanyResponse(
        Long id,
        String code,
        String name,
        String legalName,
        String registrationNo,
        String taxNo,
        String email,
        String phone,
        String logoUrl,
        String currencyCode,
        String timezone,
        boolean active,
        Long parentCompanyId,
        String parentCompanyName,
        LocalDateTime createdAt
) {}