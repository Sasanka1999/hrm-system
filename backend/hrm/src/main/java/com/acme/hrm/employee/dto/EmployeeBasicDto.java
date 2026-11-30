package com.acme.hrm.employee.dto;

public record EmployeeBasicDto(
        Long id,
        String firstName,
        String lastName,
        String empNo
) {}