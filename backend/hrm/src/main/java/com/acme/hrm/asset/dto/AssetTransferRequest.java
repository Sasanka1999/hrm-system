package com.acme.hrm.asset.dto;

import java.time.LocalDate;

public record AssetTransferRequest(
        Long employeeId,
        LocalDate transferDate,
        String notes
) {}
