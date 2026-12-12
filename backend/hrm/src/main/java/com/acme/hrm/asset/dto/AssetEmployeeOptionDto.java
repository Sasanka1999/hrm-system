package com.acme.hrm.asset.dto;

public record AssetEmployeeOptionDto(
        Long id,
        String firstName,
        String lastName,
        String empNo,
        Long companyId,
        Long branchId,
        Long departmentId
) {}
