package com.acme.hrm.asset.dto;

import java.time.LocalDate;

public record AssetReturnRequest(
        LocalDate returnedDate,
        String condition,
        String remarks
) {}
