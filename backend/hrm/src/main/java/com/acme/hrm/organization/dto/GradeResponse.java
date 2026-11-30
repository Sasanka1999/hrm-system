package com.acme.hrm.organization.dto;

import java.math.BigDecimal;

public record GradeResponse(
        Long id,
        Long companyId,
        String companyName,
        String code,
        String name,
        int level,
        BigDecimal minSalary,
        BigDecimal maxSalary,
        boolean active
) {}
