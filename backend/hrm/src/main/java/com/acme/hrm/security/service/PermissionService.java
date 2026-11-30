package com.acme.hrm.security.service;

import com.acme.hrm.security.domain.Menu;
import com.acme.hrm.security.domain.Role;
import com.acme.hrm.security.domain.RolePermission;
import com.acme.hrm.security.dto.MenuResponse;
import com.acme.hrm.security.dto.RolePermissionRequest;
import com.acme.hrm.security.dto.RolePermissionResponse;
import com.acme.hrm.security.repository.MenuRepository;
import com.acme.hrm.security.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PermissionService {

    private final MenuRepository menuRepository;
    private final RoleRepository roleRepository;

    @Transactional(readOnly = true)
    public List<MenuResponse> getAllMenus() {
        return menuRepository.findAll().stream()
                .map(m -> new MenuResponse(
                        m.getId(),
                        m.getParent() != null ? m.getParent().getId() : null,
                        m.getCode(),
                        m.getName(),
                        m.getType().name()
                )).toList();
    }

    @Transactional(readOnly = true)
    public Map<Long, RolePermissionResponse> getPermissionsForRole(Long roleId) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new RuntimeException("Role not found"));

        return role.getPermissions().stream()
                .collect(Collectors.toMap(
                        p -> p.getMenu().getId(),
                        p -> new RolePermissionResponse(
                                p.getMenu().getId(),
                                p.isCanView(),
                                p.isCanAdd(),
                                p.isCanUpdate(),
                                p.isCanDelete()
                        )
                ));
    }

    @Transactional
    public void updatePermissions(Long roleId, List<RolePermissionRequest> requests) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new RuntimeException("Role not found"));

        // 1. පරණ ඒවා අයින් කරලා, Database එකට flush කරනවා (Delete වෙන්න ඕන නිසා)
        role.getPermissions().clear();
        roleRepository.saveAndFlush(role);

        // 2. අලුත් ඒවා add කරනවා
        for (RolePermissionRequest req : requests) {
            // ඔක්කොම false නම්, ඒක save කරන්නේ නෑ
            if (!req.canView() && !req.canAdd() && !req.canUpdate() && !req.canDelete()) {
                continue;
            }

            Menu menu = menuRepository.findById(req.menuId())
                    .orElseThrow(() -> new RuntimeException("Menu not found"));

            RolePermission permission = RolePermission.builder()
                    .role(role)
                    .menu(menu)
                    .canView(req.canView())
                    .canAdd(req.canAdd())
                    .canUpdate(req.canUpdate())
                    .canDelete(req.canDelete())
                    .build();

            role.getPermissions().add(permission);
        }

        roleRepository.save(role);
    }
}