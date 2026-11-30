package com.acme.hrm.leave.service;

import com.acme.hrm.leave.domain.CompanyLeaveSettings;
import com.acme.hrm.leave.dto.LeaveSettingsRequest;
import com.acme.hrm.leave.dto.LeaveSettingsResponse;
import com.acme.hrm.leave.repository.CompanyLeaveSettingsRepository;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.repository.CompanyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LeaveSettingsService {

    private final CompanyLeaveSettingsRepository settingsRepository;
    private final CompanyRepository companyRepository;

    @Transactional(readOnly = true)
    public CompanyLeaveSettings getOrDefault(Long companyId) {
        return settingsRepository.findByCompanyId(companyId)
                .orElseGet(() -> CompanyLeaveSettings.builder()
                        .company(companyRepository.findById(companyId).orElseThrow())
                        .annualLeaves(14).casualLeaves(7).sickLeaves(14)
                        .saturdayHalfDay(false).sundayWorking(false)
                        .saturdayFirstTwoOff(true) // 🆕 Default: මුල් සති දෙකේ සෙනසුරාදා නිවාඩු
                        .saturdayLastHalfDay(true) // 🆕 Default: අන්තිම සතිවල සෙනසුරාදා අඩක් වැඩ
                        .build());
    }

    @Transactional(readOnly = true)
    public LeaveSettingsResponse getSettings(Long companyId) {
        CompanyLeaveSettings s = getOrDefault(companyId);
        return mapToResponse(s);
    }

    @Transactional
    public LeaveSettingsResponse saveSettings(LeaveSettingsRequest req) {
        Company company = companyRepository.findById(req.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        CompanyLeaveSettings settings = settingsRepository.findByCompanyId(req.companyId())
                .orElseGet(() -> CompanyLeaveSettings.builder().company(company).build());

        settings.setAnnualLeaves(req.annualLeaves());
        settings.setCasualLeaves(req.casualLeaves());
        settings.setSickLeaves(req.sickLeaves());
        settings.setSaturdayHalfDay(req.saturdayHalfDay());
        settings.setSundayWorking(req.sundayWorking());

        // 🆕 අලුත් Settings සේව් කිරීම
        settings.setSaturdayFirstTwoOff(req.saturdayFirstTwoOff());
        settings.setSaturdayLastHalfDay(req.saturdayLastHalfDay());

        return mapToResponse(settingsRepository.save(settings));
    }

    private LeaveSettingsResponse mapToResponse(CompanyLeaveSettings s) {
        return new LeaveSettingsResponse(
                s.getId(), s.getCompany().getId(),
                s.getAnnualLeaves(), s.getCasualLeaves(), s.getSickLeaves(),
                s.isSaturdayHalfDay(), s.isSundayWorking(),
                // 🆕 අලුත් fields Response එකට add කිරීම
                s.isSaturdayFirstTwoOff(), s.isSaturdayLastHalfDay()
        );
    }
}