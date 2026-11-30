package com.acme.hrm.organization.service;

import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.domain.CompanyHrSettings;
import com.acme.hrm.organization.dto.CompanyHrSettingsRequest;
import com.acme.hrm.organization.dto.CompanyHrSettingsResponse;
import com.acme.hrm.organization.repository.CompanyHrSettingsRepository;
import com.acme.hrm.organization.repository.CompanyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CompanyHrSettingsService {

    private final CompanyHrSettingsRepository settingsRepository;
    private final CompanyRepository companyRepository;

    @Transactional(readOnly = true)
    public CompanyHrSettingsResponse getSettings(Long companyId) {
        CompanyHrSettings settings = settingsRepository.findByCompanyId(companyId)
                .orElseGet(() -> createDefaultSettings(companyId));
        return mapToResponse(settings);
    }

    @Transactional
    public CompanyHrSettingsResponse updateSettings(Long companyId, CompanyHrSettingsRequest request) {
        CompanyHrSettings settings = settingsRepository.findByCompanyId(companyId)
                .orElseGet(() -> createDefaultSettings(companyId));

        if (request.defaultProbationMonths() != null) {
            settings.setDefaultProbationMonths(request.defaultProbationMonths());
        }
        if (request.maxProbationExtensionMonths() != null) {
            settings.setMaxProbationExtensionMonths(request.maxProbationExtensionMonths());
        }
        if (request.probationNotificationDays() != null) {
            settings.setProbationNotificationDays(request.probationNotificationDays());
        }

        return mapToResponse(settingsRepository.save(settings));
    }

    @Transactional
    public CompanyHrSettings getOrCreateEntity(Long companyId) {
        return settingsRepository.findByCompanyId(companyId)
                .orElseGet(() -> createDefaultSettings(companyId));
    }

    private CompanyHrSettings createDefaultSettings(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        CompanyHrSettings settings = CompanyHrSettings.builder()
                .company(company)
                .defaultProbationMonths(6)
                .maxProbationExtensionMonths(3)
                .probationNotificationDays(7)
                .build();

        return settingsRepository.save(settings);
    }

    private CompanyHrSettingsResponse mapToResponse(CompanyHrSettings s) {
        return new CompanyHrSettingsResponse(
                s.getId(),
                s.getCompany().getId(),
                s.getDefaultProbationMonths(),
                s.getMaxProbationExtensionMonths(),
                s.getProbationNotificationDays()
        );
    }
}