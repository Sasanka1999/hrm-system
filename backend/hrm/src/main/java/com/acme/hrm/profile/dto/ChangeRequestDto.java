package com.acme.hrm.profile.dto;

import java.util.Map;

public record ChangeRequestDto(
        String changeType,           // BANK_DETAIL, EMERGENCY_CONTACT
        Map<String, Object> data     // Flexible payload
) {}