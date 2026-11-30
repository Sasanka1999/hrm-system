package com.acme.hrm.organization.dto;

public record DesignationResponse(
        Long id,
        Long companyId,
        String companyName,
        Long gradeId,
        String gradeName,
        String code,
        String name,
        boolean active
) {}