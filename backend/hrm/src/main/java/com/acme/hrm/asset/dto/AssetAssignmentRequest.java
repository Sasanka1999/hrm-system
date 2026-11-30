package com.acme.hrm.asset.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record AssetAssignmentRequest(
        @NotNull Long assetId,
        @NotNull Long employeeId,
        @NotNull LocalDate assignedDate,
        @NotNull Integer quantityTaken,
        String notes
) {}