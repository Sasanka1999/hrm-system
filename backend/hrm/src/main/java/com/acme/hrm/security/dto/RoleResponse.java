package com.acme.hrm.security.dto;

public record RoleResponse(
        Long id,
        Long companyId,
        String companyName,
        String code,
        String name,
        String description,
        boolean systemRole
) {}