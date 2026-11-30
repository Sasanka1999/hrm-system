package com.acme.hrm.fleet.dto;

import java.math.BigDecimal;

public record CompanyFleetSettingsRequest(
        Integer fuelPaymentDay
) {}