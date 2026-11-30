package com.acme.hrm.organization.service;

import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.domain.Designation;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.dto.DesignationRequest;
import com.acme.hrm.organization.dto.DesignationResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.repository.DesignationRepository;
import com.acme.hrm.organization.repository.GradeRepository;
import com.acme.hrm.organization.domain.Grade;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DesignationService {

    private final DesignationRepository designationRepository;
    private final CompanyRepository companyRepository;
    private final GradeRepository gradeRepository; // 🆕 Grade එක හොයාගන්න
    private final CompanyService companyService; // 🆕

    @Transactional(readOnly = true)
    public List<DesignationResponse> getAll() {
        // 🆕 Filter Logic
        if (SecurityUtils.isSuperAdmin()) {
            return designationRepository.findAll().stream()
                    .filter(d -> !d.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        return designationRepository.findAll().stream()
                .filter(d -> !d.isDeleted())
                .filter(d -> d.getCompany() != null && allowedCompanyIds.contains(d.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public DesignationResponse create(DesignationRequest request) {
        Company company = companyRepository.findById(request.companyId()).orElseThrow();

        Designation desig = Designation.builder()
                .company(company)
                .name(request.name())
                .build();

        // Grade එකක් තියෙනවා නම් ඒක set කරනවා
        if (request.gradeId() != null) {
            Grade grade = gradeRepository.findById(request.gradeId()).orElse(null);
            desig.setGrade(grade);
        }

        return mapToResponse(designationRepository.save(desig));
    }

    @Transactional
    public DesignationResponse update(Long id, DesignationRequest request) {
        Designation desig = designationRepository.findById(id).orElseThrow();
        Company company = companyRepository.findById(request.companyId()).orElseThrow();

        desig.setCompany(company);
        desig.setName(request.name());

        if (request.gradeId() != null) {
            Grade grade = gradeRepository.findById(request.gradeId()).orElse(null);
            desig.setGrade(grade);
        } else {
            desig.setGrade(null);
        }

        return mapToResponse(designationRepository.save(desig));
    }

    @Transactional
    public void delete(Long id) {
        Designation desig = designationRepository.findById(id).orElseThrow();
        desig.setDeleted(true);
        designationRepository.save(desig);
    }

    // 🆕 DesignationResponse එකේ fields 8ට හරියටම හැදුවා
    private DesignationResponse mapToResponse(Designation d) {
        return new DesignationResponse(
                d.getId(),
                d.getCompany() != null ? d.getCompany().getId() : null,
                d.getCompany() != null ? d.getCompany().getName() : "N/A",
                d.getGrade() != null ? d.getGrade().getId() : null,     // Grade ID
                d.getGrade() != null ? d.getGrade().getName() : null,   // Grade Name
                d.getCode(),                                            // Code (ඔබේ Entity එකේ තියෙනවා නම්)
                d.getName(),                                            // Name
                d.isActive()                                            // Active
        );
    }
}