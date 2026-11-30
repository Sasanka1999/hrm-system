package com.acme.hrm.asset.dto;

public record AssetCategoryResponse(
        Long id,
        String name,
        String description,
        String fields
) {}