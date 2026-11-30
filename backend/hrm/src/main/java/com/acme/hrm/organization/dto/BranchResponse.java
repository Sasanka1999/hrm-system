package com.acme.hrm.organization.dto;

public record BranchResponse(
        Long id,
        Long companyId,
        String companyName,
        String code,
        String name,
        String addressLine1,
        String city,
        String phone,
        String email,
        boolean active,
        java.math.BigDecimal latitude,
        java.math.BigDecimal longitude,
        Integer geofenceRadius
) {}