package com.acme.hrm.security.dto;

public record MenuResponse(
        Long id,
        Long parentId,
        String code,
        String name,
        String menuType
) {}