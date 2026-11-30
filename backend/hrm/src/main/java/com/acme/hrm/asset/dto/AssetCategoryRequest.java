package com.acme.hrm.asset.dto;

import jakarta.validation.constraints.NotBlank;

public record AssetCategoryRequest(
        @NotBlank(message = "Category name is required") String name,
        String description,
        String fields
) {}