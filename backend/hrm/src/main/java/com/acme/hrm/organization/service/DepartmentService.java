package com.acme.hrm.organization.service;

import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.domain.Department;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.dto.DepartmentRequest;
import com.acme.hrm.organization.dto.DepartmentResponse;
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
    private final CompanyService companyService; // 🆕

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAll() {
        // 🆕 Filter Logic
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
                .filter(d -> d.getCompany() != null && allowedCompanyIds.contains(d.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Department dept = Department.builder()
                .company(company)
                .name(request.name())
                // ඔබේ Request එකේ තව fields තියෙනවා නම් (code, description, parentId) ඒවා මෙතනට එකතු කරන්න
                .build();

        return mapToResponse(departmentRepository.save(dept));
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department dept = departmentRepository.findById(id).orElseThrow();
        Company company = companyRepository.findById(request.companyId()).orElseThrow();

        dept.setCompany(company);
        dept.setName(request.name());

        // ඔබේ Request එකේ තව fields තියෙනවා නම් ඒවා මෙතනට එකතු කරන්න

        return mapToResponse(departmentRepository.save(dept));
    }

    @Transactional
    public void delete(Long id) {
        Department dept = departmentRepository.findById(id).orElseThrow();
        dept.setDeleted(true);
        departmentRepository.save(dept);
    }

    // 🆕 DepartmentResponse එකේ fields 11ට හරියටම හැදුවා
    private DepartmentResponse mapToResponse(Department d) {
        return new DepartmentResponse(
                d.getId(),
                d.getCompany() != null ? d.getCompany().getId() : null,
                d.getCompany() != null ? d.getCompany().getName() : "N/A",
                d.getParent() != null ? d.getParent().getId() : null,      // Parent ID
                d.getParent() != null ? d.getParent().getName() : null,    // Parent Name
                null, // d.getManager() != null ? d.getManager().getId() : null, (Manager ID - Entity එකේ නැත්නම් null)
                null, // d.getManager() != null ? d.getManager().getName() : null, (Manager Name - Entity එකේ නැත්නම් null)
                d.getCode(),        // Code (ඔබේ Entity එකේ තියෙනවා නම්)
                d.getName(),
                d.getDescription(), // Description (ඔබේ Entity එකේ තියෙනවා නම්)
                d.isActive()
        );
    }
}