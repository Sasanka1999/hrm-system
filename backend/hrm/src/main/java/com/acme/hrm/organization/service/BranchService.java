package com.acme.hrm.organization.service;

import com.acme.hrm.organization.domain.Branch;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.dto.BranchRequest;
import com.acme.hrm.organization.dto.BranchResponse;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.BranchRepository;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BranchService {

    private final BranchRepository branchRepository;
    private final CompanyRepository companyRepository;
    private final CompanyService companyService;

    @Transactional(readOnly = true)
    public List<BranchResponse> getAll() {
        if (SecurityUtils.isSuperAdmin()) {
            return branchRepository.findAll().stream()
                    .filter(b -> !b.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        return branchRepository.findAll().stream()
                .filter(b -> !b.isDeleted())
                .filter(b -> b.getCompany() != null && allowedCompanyIds.contains(b.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BranchResponse getBranchById(Long id) {
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Branch not found"));
        return mapToResponse(branch);
    }

    @Transactional
    public BranchResponse create(BranchRequest request) {
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Branch branch = Branch.builder()
                .company(company)
                .code(request.code())
                .name(request.name())
                .addressLine1(request.addressLine1())
                .city(request.city())
                .phone(request.phone())
                .email(request.email())
                .latitude(request.latitude())
                .longitude(request.longitude())
                .geofenceRadius(request.geofenceRadius() != null ? request.geofenceRadius() : 100)
                .build();

        return mapToResponse(branchRepository.save(branch));
    }

    @Transactional
    public BranchResponse updateBranch(Long id, BranchRequest request) {
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Branch not found"));

        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        branch.setCompany(company);
        branch.setCode(request.code());
        branch.setName(request.name());
        branch.setAddressLine1(request.addressLine1());
        branch.setCity(request.city());
        branch.setPhone(request.phone());
        branch.setEmail(request.email());
        branch.setLatitude(request.latitude());
        branch.setLongitude(request.longitude());
        if (request.geofenceRadius() != null) branch.setGeofenceRadius(request.geofenceRadius());

        return mapToResponse(branchRepository.save(branch));
    }

    @Transactional
    public void deleteBranch(Long id) {
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Branch not found"));
        branch.setDeleted(true);
        branchRepository.save(branch);
    }

    private BranchResponse mapToResponse(Branch b) {
        return new BranchResponse(
                b.getId(),
                b.getCompany() != null ? b.getCompany().getId() : null,
                b.getCompany() != null ? b.getCompany().getName() : "N/A",
                b.getCode(),
                b.getName(),
                b.getAddressLine1(),
                b.getCity(),
                b.getPhone(),
                b.getEmail(),
                b.isActive(),
                b.getLatitude(),
                b.getLongitude(),
                b.getGeofenceRadius()
        );
    }
}