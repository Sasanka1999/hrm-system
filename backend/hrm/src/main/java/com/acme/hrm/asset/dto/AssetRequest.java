package com.acme.hrm.asset.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record AssetRequest(
        @NotNull Long companyId,
        @NotNull Long categoryId,
        @NotBlank String assetName,
        String serialNumber,
        String status,
        Integer totalQuantity,
        Boolean isGroupAsset,
        String details, // 🆕 Details (JSON String)
        LocalDate purchaseDate,
        String notes
) {}