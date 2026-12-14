package com.acme.hrm.organization.service;

import com.acme.hrm.organization.domain.Branch;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.domain.Department;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.dto.DepartmentRequest;
import com.acme.hrm.organization.dto.DepartmentResponse;
import com.acme.hrm.organization.repository.BranchRepository;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.repository.DepartmentRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final CompanyRepository companyRepository;
    private final BranchRepository branchRepository;
    private final CompanyService companyService;

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAll() {
        if (SecurityUtils.isSuperAdmin()) {
            return departmentRepository.findAll().stream()
                    .filter(d -> !d.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        return departmentRepository.findAll().stream()
                .filter(d -> !d.isDeleted())
                .filter(d -> d.getCompany() != null
                        && allowedCompanyIds.contains(d.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Department dept = Department.builder()
                .company(company)
                .branch(resolveBranch(request.branchId(), company))
                .parent(resolveParent(request.parentId(), company, null))
                .code(request.code().trim())
                .name(request.name().trim())
                .description(request.description())
                .build();

        return mapToResponse(departmentRepository.save(dept));
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Department not found"));

        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        dept.setCompany(company);
        dept.setBranch(resolveBranch(request.branchId(), company));
        dept.setParent(resolveParent(request.parentId(), company, id));
        dept.setCode(request.code().trim());
        dept.setName(request.name().trim());
        dept.setDescription(request.description());

        return mapToResponse(departmentRepository.save(dept));
    }

    private Branch resolveBranch(Long branchId, Company company) {
        if (branchId == null) {
            return null;
        }

        Branch branch = branchRepository.findById(branchId)
                .orElseThrow(() -> new RuntimeException("Branch not found"));

        if (branch.getCompany() == null
                || !branch.getCompany().getId().equals(company.getId())) {
            throw new IllegalArgumentException(
                    "Branch must belong to the selected company");
        }

        return branch;
    }

    private Department resolveParent(Long parentId, Company company, Long currentDepartmentId) {
        if (parentId == null) {
            return null;
        }

        if (currentDepartmentId != null && currentDepartmentId.equals(parentId)) {
            throw new IllegalArgumentException(
                    "Department cannot be its own parent");
        }

        Department parent = departmentRepository.findById(parentId)
                .orElseThrow(() -> new RuntimeException("Parent department not found"));

        if (parent.getCompany() == null
                || !parent.getCompany().getId().equals(company.getId())) {
            throw new IllegalArgumentException(
                    "Parent department must belong to the selected company");
        }

        return parent;
    }

    @Transactional
    public void delete(Long id) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Department not found"));

        dept.setDeleted(true);
        departmentRepository.save(dept);
    }

    private DepartmentResponse mapToResponse(Department d) {
        return new DepartmentResponse(
                d.getId(),
                d.getCompany() != null ? d.getCompany().getId() : null,
                d.getCompany() != null ? d.getCompany().getName() : "N/A",
                d.getParent() != null ? d.getParent().getId() : null,
                d.getParent() != null ? d.getParent().getName() : null,
                null,
                null,
                d.getCode(),
                d.getName(),
                d.getDescription(),
                d.isActive()
        );
    }
}
