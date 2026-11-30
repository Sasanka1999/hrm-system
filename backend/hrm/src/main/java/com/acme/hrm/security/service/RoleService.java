package com.acme.hrm.security.service;

import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.security.domain.Role;
import com.acme.hrm.security.dto.RoleRequest;
import com.acme.hrm.security.dto.RoleResponse;
import com.acme.hrm.security.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoleService {

    private final RoleRepository roleRepository;
    private final CompanyRepository companyRepository;
    private final CompanyService companyService; // 🆕 Inject කරගන්නවා

    @Transactional(readOnly = true)
    public List<RoleResponse> getAll() {
        // 1. Super Admin නම් හැම Role එකක්ම පේනවා
        if (SecurityUtils.isSuperAdmin()) {
            return roleRepository.findAll().stream()
                    .filter(r -> !r.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        // 2. අනිත් අයට පේන්න පුළුවන් Companies ටික ගන්නවා
        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        // 3. ඒ Companies වල තියෙන Roles විතරක් එවනවා
        return roleRepository.findAll().stream()
                .filter(r -> !r.isDeleted())
                .filter(r -> r.getCompany() != null && allowedCompanyIds.contains(r.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public RoleResponse create(RoleRequest request) {
        if (roleRepository.findByCode(request.code()).isPresent()) {
            throw new RuntimeException("Role code already exists");
        }

        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Role role = Role.builder()
                .company(company)
                .code(request.code().toUpperCase())
                .name(request.name())
                .description(request.description())
                .systemRole(false)
                .build();

        return mapToResponse(roleRepository.save(role));
    }

    @Transactional
    public RoleResponse update(Long id, RoleRequest request) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Role not found"));

        if (role.isSystemRole()) {
            throw new RuntimeException("Cannot edit system roles");
        }

        role.setName(request.name());
        role.setDescription(request.description());

        return mapToResponse(roleRepository.save(role));
    }

    @Transactional
    public void delete(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Role not found"));

        if (role.isSystemRole()) {
            throw new RuntimeException("Cannot delete system roles");
        }

        role.setDeleted(true);
        roleRepository.save(role);
    }

    private RoleResponse mapToResponse(Role role) {
        Long companyId = null;
        String companyName = "N/A";

        try {
            if (role.getCompany() != null) {
                companyId = role.getCompany().getId();
                companyName = role.getCompany().getName();
            }
        } catch (Exception e) {
            companyName = "Deleted Company";
        }

        return new RoleResponse(
                role.getId(),
                companyId,
                companyName,
                role.getCode(),
                role.getName(),
                role.getDescription(),
                role.isSystemRole()
        );
    }
}