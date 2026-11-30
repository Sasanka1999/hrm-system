package com.acme.hrm.security.dto;

public record RolePermissionRequest(
        Long menuId,
        boolean canView,
        boolean canAdd,
        boolean canUpdate,
        boolean canDelete
) {}