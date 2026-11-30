package com.acme.hrm.organization.dto;

public record DepartmentResponse(
        Long id,
        Long companyId,
        String companyName,
        Long branchId,
        String branchName,
        Long parentId,
        String parentName,
        String code,
        String name,
        String description,
        boolean active
) {}