package com.acme.hrm.organization.service;

import com.acme.hrm.organization.domain.Branch;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.dto.CompanyRequest;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.BranchRepository;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.security.domain.User;
import com.acme.hrm.security.repository.UserRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final BranchRepository branchRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<CompanyResponse> getAllCompanies() {
        // 0. ලොග් වෙලා නැත්නම් (Login Screen එකේදී) හැම කම්පැනි එකක්ම පෙන්නන්න
        if (SecurityUtils.getCurrentUser() == null) {
            return companyRepository.findAll().stream()
                    .filter(c -> !c.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        // 1. System Admin (SUPER_ADMIN) නම් හැම Group එකකම හැම Company එකක්ම පේනවා
        if (SecurityUtils.isSuperAdmin()) {
            return companyRepository.findAll().stream()
                    .filter(c -> !c.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        // 2. Custom Company Access තියෙනවද බලමු (user_company_access table එකෙන්)
        Long userId = SecurityUtils.getCurrentUser().getId();
        User user = userRepository.findById(userId).orElse(null);

        if (user != null && user.getAccessibleCompanies() != null && !user.getAccessibleCompanies().isEmpty()) {
            return user.getAccessibleCompanies().stream()
                    .filter(c -> !c.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        // 3. එහෙම නැත්නම් යූසර් ඉන්න Company එකට අනුව තීරණය කරමු
        Long currentCompanyId = SecurityUtils.getCurrentCompanyId();
        if (currentCompanyId == null) {
            return List.of();
        }

        Company myCompany = companyRepository.findById(currentCompanyId).orElse(null);
        if (myCompany == null || myCompany.isDeleted()) {
            return List.of();
        }

        List<Company> allowedCompanies = new ArrayList<>();

        if (myCompany.getParentCompany() == null) {
            // 🆕 Case A: යූසර් ඉන්නේ Group (Parent Company) එකක නම්
            // ඒ Group එකයි, ඒකට යටතේ තියෙන අනිත් Sub-companies ඔක්කොම එකතු කරමු
            allowedCompanies.add(myCompany);

            List<Company> childCompanies = companyRepository.findByParentCompanyId(myCompany.getId());
            for (Company child : childCompanies) {
                if (!child.isDeleted()) {
                    allowedCompanies.add(child);
                }
            }
        } else {
            // 🆕 Case B: යූසර් ඉන්නේ Sub-company එකක නම්
            // එයාට පේන්න ඕනේ එයා ඉන්න Company එක විතරයි. (අනිත් සහෝදර Company වලට යන්න බෑ)
            allowedCompanies.add(myCompany);
        }

        return allowedCompanies.stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CompanyResponse getCompanyById(Long id) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Company not found with id: " + id));
        return mapToResponse(company);
    }

    @Transactional
    public CompanyResponse createCompany(CompanyRequest request) {
        if (companyRepository.existsByCode(request.code())) {
            throw new RuntimeException("Company code already exists: " + request.code());
        }

        Company company = Company.builder()
                .code(request.code())
                .name(request.name())
                .legalName(request.legalName())
                .registrationNo(request.registrationNo())
                .taxNo(request.taxNo())
                .email(request.email())
                .phone(request.phone())
                .currencyCode(request.currencyCode() != null ? request.currencyCode() : "LKR")
                .timezone(request.timezone() != null ? request.timezone() : "Asia/Colombo")
                .build();

        if (request.parentCompanyId() != null) {
            Company parent = companyRepository.findById(request.parentCompanyId())
                    .orElseThrow(() -> new RuntimeException("Parent Company not found"));
            company.setParentCompany(parent);
        }

        Company saved = companyRepository.save(company);
        return mapToResponse(saved);
    }

    @Transactional
    public CompanyResponse updateCompany(Long id, CompanyRequest request) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        if (!company.getCode().equals(request.code()) && companyRepository.existsByCode(request.code())) {
            throw new RuntimeException("Company code already exists: " + request.code());
        }

        company.setCode(request.code());
        company.setName(request.name());
        company.setLegalName(request.legalName());
        company.setRegistrationNo(request.registrationNo());
        company.setTaxNo(request.taxNo());
        company.setEmail(request.email());
        company.setPhone(request.phone());
        company.setLogoUrl(request.logoUrl());
        company.setCurrencyCode(request.currencyCode() != null ? request.currencyCode() : "LKR");
        company.setTimezone(request.timezone() != null ? request.timezone() : "Asia/Colombo");

        if (request.parentCompanyId() != null) {
            Company parent = companyRepository.findById(request.parentCompanyId())
                    .orElseThrow(() -> new RuntimeException("Parent Company not found"));
            company.setParentCompany(parent);
        } else {
            company.setParentCompany(null);
        }

        return mapToResponse(companyRepository.save(company));
    }

    @Transactional
    public void deleteCompany(Long id) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        company.setDeleted(true);
        companyRepository.save(company);

        List<Branch> branches = branchRepository.findByCompanyId(id);
        if (!branches.isEmpty()) {
            for (Branch branch : branches) {
                branch.setDeleted(true);
            }
            branchRepository.saveAll(branches);
        }

        List<Company> childCompanies = companyRepository.findByParentCompanyId(id);
        for (Company child : childCompanies) {
            deleteCompany(child.getId());
        }
    }

    private CompanyResponse mapToResponse(Company company) {
        return new CompanyResponse(
                company.getId(), company.getCode(), company.getName(), company.getLegalName(),
                company.getRegistrationNo(), company.getTaxNo(), company.getEmail(), company.getPhone(),
                company.getLogoUrl(), company.getCurrencyCode(), company.getTimezone(), company.isActive(),
                company.getParentCompany() != null ? company.getParentCompany().getId() : null,
                company.getParentCompany() != null ? company.getParentCompany().getName() : null,
                company.getCreatedAt()
        );
    }
}