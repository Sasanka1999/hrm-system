package com.acme.hrm.security.dto;

public record RolePermissionResponse(
        Long menuId,
        boolean canView,
        boolean canAdd,
        boolean canUpdate,
        boolean canDelete
) {}