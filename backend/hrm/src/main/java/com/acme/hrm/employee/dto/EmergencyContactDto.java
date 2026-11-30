package com.acme.hrm.employee.dto;

public record EmergencyContactDto(
        String contactName,
        String relationship,
        String phoneNumber,
        String address
) {}