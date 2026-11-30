package com.acme.hrm.employee.dto;

public record DocumentVerifyRequest(
        boolean verified,
        String notes
) {}