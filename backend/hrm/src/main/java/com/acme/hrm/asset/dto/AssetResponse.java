package com.acme.hrm.asset.dto;

import java.time.LocalDate;

public record AssetResponse(
        Long id,
        Long companyId,
        String companyName,
        Long categoryId,
        String categoryName,
        String assetName,
        String serialNumber,
        String status,
        Integer totalQuantity,
        Integer availableQuantity,
        boolean isGroupAsset,
        String details, // 🆕 Details
        LocalDate purchaseDate,
        String notes,
        Long currentEmployeeId,
        String currentEmployeeName
) {}