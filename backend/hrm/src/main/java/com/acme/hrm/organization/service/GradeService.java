package com.acme.hrm.organization.service;

import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.domain.Grade;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.dto.GradeRequest;
import com.acme.hrm.organization.dto.GradeResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.repository.GradeRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GradeService {

    private final GradeRepository gradeRepository;
    private final CompanyRepository companyRepository;
    private final CompanyService companyService;

    @Transactional(readOnly = true)
    public List<GradeResponse> getAll() {
        if (SecurityUtils.isSuperAdmin()) {
            return gradeRepository.findAll().stream()
                    .filter(g -> !g.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        return gradeRepository.findAll().stream()
                .filter(g -> !g.isDeleted())
                .filter(g -> g.getCompany() != null && allowedCompanyIds.contains(g.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public GradeResponse create(GradeRequest request) {
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Grade grade = Grade.builder()
                .company(company)
                .code(request.code())
                .name(request.name())
                .level(request.level()) // 🆕 int නම් null check අවශ්‍ය නෑ
                .minSalary(request.minSalary() != null ? request.minSalary() : BigDecimal.ZERO)
                .maxSalary(request.maxSalary() != null ? request.maxSalary() : BigDecimal.ZERO)
                .build();

        return mapToResponse(gradeRepository.save(grade));
    }

    @Transactional
    public GradeResponse update(Long id, GradeRequest request) {
        Grade grade = gradeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Grade not found"));

        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        grade.setCompany(company);
        grade.setCode(request.code());
        grade.setName(request.name());

        grade.setLevel(request.level()); // 🆕 int නම් null check අවශ්‍ය නෑ
        if (request.minSalary() != null) grade.setMinSalary(request.minSalary());
        if (request.maxSalary() != null) grade.setMaxSalary(request.maxSalary());

        return mapToResponse(gradeRepository.save(grade));
    }

    @Transactional
    public void delete(Long id) {
        Grade grade = gradeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Grade not found"));
        grade.setDeleted(true);
        gradeRepository.save(grade);
    }

    private GradeResponse mapToResponse(Grade g) {
        return new GradeResponse(
                g.getId(),
                g.getCompany() != null ? g.getCompany().getId() : null,
                g.getCompany() != null ? g.getCompany().getName() : "N/A",
                g.getCode(),
                g.getName(),
                g.getLevel(),
                g.getMinSalary(),
                g.getMaxSalary(),
                g.isActive()
        );
    }
}