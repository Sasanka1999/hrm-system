package com.acme.hrm.payroll.web;

import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.payroll.dto.PayrollSettingsRequest;
import com.acme.hrm.payroll.dto.PayrollSettingsResponse;
import com.acme.hrm.payroll.service.CompanyPayrollSettingsService;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payroll-settings")
@RequiredArgsConstructor
public class CompanyPayrollSettingsController {

    private final CompanyPayrollSettingsService service;
    private final CompanyService companyService; // 🆕 Security Check එකට

    @GetMapping("/company/{companyId}")
    public PayrollSettingsResponse getByCompany(@PathVariable Long companyId) {
        validateCompanyAccess(companyId); // 🆕 Check
        return service.getByCompany(companyId);
    }

    @PutMapping("/company/{companyId}")
    public PayrollSettingsResponse save(
            @PathVariable Long companyId,
            @RequestBody PayrollSettingsRequest req
    ) {
        validateCompanyAccess(companyId); // 🆕 Check
        return service.save(companyId, req);
    }

    // 🆕 Helper Method එක
    private void validateCompanyAccess(Long companyId) {
        if (SecurityUtils.isSuperAdmin()) return; // Super Admin ට හැම දෙයක්ම පුළුවන්

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        boolean hasAccess = allowedCompanies.stream().anyMatch(c -> c.id().equals(companyId));

        if (!hasAccess) {
            throw new RuntimeException("Access Denied: You do not have permission to access this company's payroll settings.");
        }
    }
}