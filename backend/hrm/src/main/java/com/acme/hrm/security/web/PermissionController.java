package com.acme.hrm.security.web;


import com.acme.hrm.security.dto.MenuResponse;
import com.acme.hrm.security.dto.RolePermissionRequest;
import com.acme.hrm.security.dto.RolePermissionResponse;
import com.acme.hrm.security.service.PermissionService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
@RestController
@RequestMapping("/api/permissions")
@RequiredArgsConstructor
public class PermissionController {

    private final PermissionService permissionService;

    @GetMapping("/menus")
    public List<MenuResponse> getAllMenus() {
        return permissionService.getAllMenus();
    }

    @GetMapping("/roles/{roleId}")
    public Map<Long, RolePermissionResponse> getRolePermissions(@PathVariable Long roleId) {
        return permissionService.getPermissionsForRole(roleId);
    }

    @PutMapping("/roles/{roleId}")
    public void updatePermissions(@PathVariable Long roleId, @RequestBody List<RolePermissionRequest> requests) {
        permissionService.updatePermissions(roleId, requests);
    }
}