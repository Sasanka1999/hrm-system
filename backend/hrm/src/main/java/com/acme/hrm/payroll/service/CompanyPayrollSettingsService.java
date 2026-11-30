package com.acme.hrm.payroll.service;

import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.payroll.domain.CompanyPayrollSettings;
import com.acme.hrm.payroll.domain.WelfareTier;
import com.acme.hrm.payroll.dto.PayrollSettingsRequest;
import com.acme.hrm.payroll.dto.PayrollSettingsResponse;
import com.acme.hrm.payroll.dto.WelfareTierDto;
import com.acme.hrm.payroll.repository.CompanyPayrollSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CompanyPayrollSettingsService {

    private final CompanyPayrollSettingsRepository settingsRepo;
    private final CompanyRepository companyRepository;

    @Transactional(readOnly = true)
    public PayrollSettingsResponse getByCompany(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        return settingsRepo.findByCompanyId(companyId)
                .map(s -> toResponse(s, true))
                .orElseGet(() -> new PayrollSettingsResponse(
                        null, companyId, company.getName(),
                        new BigDecimal("8.00"), new BigDecimal("12.00"), new BigDecimal("3.00"),
                        BigDecimal.ZERO, BigDecimal.ZERO,
                        new BigDecimal("1.50"), new BigDecimal("240.00"), 20,
                        3, "FIXED", new BigDecimal("500.00"), new BigDecimal("30.00"),
                        25, 20, 23, // Salary Payment Day, Attendance Cut-off Day, Processing Day
                        BigDecimal.ZERO, BigDecimal.ZERO, null,
                        new ArrayList<>(),
                        false
                ));
    }

    @Transactional(readOnly = true)
    public CompanyPayrollSettings getOrDefault(Long companyId) {
        return settingsRepo.findByCompanyId(companyId)
                .orElseGet(() -> {
                    Company company = companyRepository.findById(companyId)
                            .orElseThrow(() -> new RuntimeException("Company not found"));
                    return CompanyPayrollSettings.builder()
                            .company(company)
                            .build();
                });
    }

    @Transactional
    public PayrollSettingsResponse save(Long companyId, PayrollSettingsRequest req) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        CompanyPayrollSettings settings = settingsRepo.findByCompanyId(companyId)
                .orElseGet(() -> CompanyPayrollSettings.builder().company(company).build());

        // Statutory & Welfare
        if (req.epfEmployeeRate() != null) settings.setEpfEmployeeRate(req.epfEmployeeRate());
        if (req.epfEmployerRate() != null) settings.setEpfEmployerRate(req.epfEmployerRate());
        if (req.etfEmployerRate() != null) settings.setEtfEmployerRate(req.etfEmployerRate());
        if (req.welfareDeduction() != null) settings.setWelfareDeduction(req.welfareDeduction());
        if (req.welfareEmployerContribution() != null) settings.setWelfareEmployerContribution(req.welfareEmployerContribution());

        // OT Settings
        if (req.otMultiplier() != null) settings.setOtMultiplier(req.otMultiplier());
        if (req.otDivisor() != null) settings.setOtDivisor(req.otDivisor());
        if (req.otGracePeriodMinutes() != null) settings.setOtGracePeriodMinutes(req.otGracePeriodMinutes());

        // Late & Absent Settings
        if (req.lateFreeDaysPerMonth() != null) settings.setLateFreeDaysPerMonth(req.lateFreeDaysPerMonth());
        if (req.lateDeductionType() != null) settings.setLateDeductionType(req.lateDeductionType());
        if (req.lateFixedAmount() != null) settings.setLateFixedAmount(req.lateFixedAmount());
        if (req.absentDivisor() != null) settings.setAbsentDivisor(req.absentDivisor());

        // Schedule Dates
        if (req.salaryPaymentDay() != null) settings.setSalaryPaymentDay(req.salaryPaymentDay());
        if (req.attendanceCutoffDay() != null) settings.setAttendanceCutoffDay(req.attendanceCutoffDay());
        if (req.payrollProcessingDay() != null) settings.setPayrollProcessingDay(req.payrollProcessingDay());

        // Fuel Settings (Payment Day අයින් කළා)
        if (req.petrolPrice() != null) settings.setPetrolPrice(req.petrolPrice());
        if (req.dieselPrice() != null) settings.setDieselPrice(req.dieselPrice());

        // Welfare Tiers
        if (req.welfareTiers() != null) {

            if (settings.getWelfareTiers() == null) {
                settings.setWelfareTiers(new ArrayList<>());
            } else {
                settings.getWelfareTiers().clear();
            }

            for (WelfareTierDto dto : req.welfareTiers()) {
                settings.getWelfareTiers().add(WelfareTier.builder()
                        .settings(settings)
                        .minSalary(dto.minSalary())
                        .maxSalary(dto.maxSalary())
                        .employeeRate(dto.employeeRate())
                        .employerRate(dto.employerRate())
                        .build());
            }
        }

        if (req.welfareTiers() != null) {
            for (WelfareTierDto dto : req.welfareTiers()) {
                settings.getWelfareTiers().add(WelfareTier.builder()
                        .settings(settings)
                        .minSalary(dto.minSalary())
                        .maxSalary(dto.maxSalary())
                        .employeeRate(dto.employeeRate())
                        .employerRate(dto.employerRate())
                        .build());
            }
        }

        if (req.welfareTiers() != null) {
            for (WelfareTierDto dto : req.welfareTiers()) {
                settings.getWelfareTiers().add(WelfareTier.builder()
                        .settings(settings)
                        .minSalary(dto.minSalary())
                        .maxSalary(dto.maxSalary())
                        .employeeRate(dto.employeeRate())
                        .employerRate(dto.employerRate())
                        .build());
            }
        }

        CompanyPayrollSettings saved = settingsRepo.save(settings);
        return toResponse(saved, true);
    }

    private PayrollSettingsResponse toResponse(CompanyPayrollSettings s, boolean exists) {
        List<WelfareTierDto> tierDtos = s.getWelfareTiers() == null ? new ArrayList<>() :
                s.getWelfareTiers().stream().map(t -> new WelfareTierDto(
                        t.getMinSalary(), t.getMaxSalary(), t.getEmployeeRate(), t.getEmployerRate()
                )).collect(Collectors.toList());

        return new PayrollSettingsResponse(
                s.getId(),
                s.getCompany().getId(),
                s.getCompany().getName(),
                s.getEpfEmployeeRate(),
                s.getEpfEmployerRate(),
                s.getEtfEmployerRate(),
                s.getWelfareDeduction(),
                s.getWelfareEmployerContribution(),
                s.getOtMultiplier(),
                s.getOtDivisor(),
                s.getOtGracePeriodMinutes(),
                s.getLateFreeDaysPerMonth(),
                s.getLateDeductionType(),
                s.getLateFixedAmount(),
                s.getAbsentDivisor(),
                s.getSalaryPaymentDay(),
                s.getAttendanceCutoffDay(),
                s.getPayrollProcessingDay(),
                s.getPetrolPrice(),
                s.getDieselPrice(),
                null, // fuelPaymentDay එක null කරන්න
                tierDtos,
                exists
        );
    }
}