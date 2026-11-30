package com.acme.hrm.organization.dto;

public record CompanyHrSettingsResponse(
        Long id,
        Long companyId,
        Integer defaultProbationMonths,
        Integer maxProbationExtensionMonths,
        Integer probationNotificationDays
) {}