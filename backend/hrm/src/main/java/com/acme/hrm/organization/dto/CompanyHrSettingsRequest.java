package com.acme.hrm.organization.dto;

public record CompanyHrSettingsRequest(
        Integer defaultProbationMonths,
        Integer maxProbationExtensionMonths,
        Integer probationNotificationDays
) {}