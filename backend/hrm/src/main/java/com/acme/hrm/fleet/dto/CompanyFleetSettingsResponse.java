package com.acme.hrm.fleet.dto;

public record CompanyFleetSettingsResponse(
        Long id,
        Long companyId,
        Integer fuelPaymentDay
) {}