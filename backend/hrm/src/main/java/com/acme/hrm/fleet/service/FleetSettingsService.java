package com.acme.hrm.fleet.service;

import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.fleet.domain.CompanyFleetSettings;
import com.acme.hrm.fleet.domain.EmployeeFuelSetting;
import com.acme.hrm.fleet.dto.CompanyFleetSettingsRequest;
import com.acme.hrm.fleet.dto.CompanyFleetSettingsResponse;
import com.acme.hrm.fleet.dto.EmployeeFuelSettingRequest;
import com.acme.hrm.fleet.dto.EmployeeFuelSettingResponse;
import com.acme.hrm.fleet.repository.CompanyFleetSettingsRepository;
import com.acme.hrm.fleet.repository.EmployeeFuelSettingRepository;
import com.acme.hrm.organization.repository.CompanyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class FleetSettingsService {

    private final CompanyFleetSettingsRepository companySettingsRepo;
    private final EmployeeFuelSettingRepository employeeSettingsRepo;
    private final CompanyRepository companyRepo;
    private final EmployeeRepository employeeRepo;

    @Transactional
    public CompanyFleetSettings updateCompanySettings(Long companyId, CompanyFleetSettingsRequest req) {
        CompanyFleetSettings settings = companySettingsRepo.findByCompanyId(companyId)
                .orElseGet(() -> CompanyFleetSettings.builder()
                        .company(companyRepo.findById(companyId).orElseThrow())
                        .fuelPaymentDay(25)
                        .build());

        if (req.fuelPaymentDay() != null) settings.setFuelPaymentDay(req.fuelPaymentDay());
        return companySettingsRepo.save(settings);
    }

    @Transactional
    public EmployeeFuelSettingResponse updateEmployeeSetting(Long employeeId, EmployeeFuelSettingRequest req) {
        EmployeeFuelSetting setting = employeeSettingsRepo.findByEmployeeId(employeeId)
                .orElseGet(() -> EmployeeFuelSetting.builder()
                        .employee(employeeRepo.findById(employeeId).orElseThrow(() -> new RuntimeException("Employee not found")))
                        .build());

        setting.setAllowanceType(req.allowanceType() != null ? req.allowanceType() : "NONE");
        setting.setFixedAmount(req.fixedAmount() != null ? req.fixedAmount() : BigDecimal.ZERO);
        setting.setRatePerKm(req.ratePerKm() != null ? req.ratePerKm() : BigDecimal.ZERO);
        setting.setMaxMonthlyLimit(req.maxMonthlyLimit() != null ? req.maxMonthlyLimit() : BigDecimal.ZERO);
        setting.setFuelQuotaLiters(req.fuelQuotaLiters() != null ? req.fuelQuotaLiters() : BigDecimal.ZERO);
        setting.setKmPerLiter(req.kmPerLiter() != null ? req.kmPerLiter() : BigDecimal.ZERO);
        setting.setVehicleType(req.vehicleType());
        setting.setAssignedVehicleNo(req.assignedVehicleNo());
        setting.setPaymentDay(req.paymentDay() != null ? req.paymentDay() : 0);

        EmployeeFuelSetting saved = employeeSettingsRepo.save(setting);

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public EmployeeFuelSettingResponse getEmployeeSetting(Long employeeId) {
        return employeeSettingsRepo.findByEmployeeId(employeeId)
                .map(this::mapToResponse)
                .orElse(null);
    }

    private EmployeeFuelSettingResponse mapToResponse(EmployeeFuelSetting s) {
        return new EmployeeFuelSettingResponse(
                s.getId(),
                s.getEmployee().getId(),
                s.getAllowanceType(),
                s.getFixedAmount(),
                s.getRatePerKm(),
                s.getMaxMonthlyLimit(),
                s.getFuelQuotaLiters(),
                s.getKmPerLiter(),
                s.getVehicleType(),
                s.getAssignedVehicleNo(),
                s.getPaymentDay()
        );
    }

    public CompanyFleetSettingsResponse getCompanySettings(Long companyId) {
        CompanyFleetSettings settings = companySettingsRepo.findByCompanyId(companyId).orElse(null);
        if (settings == null) return null;
        return new CompanyFleetSettingsResponse(
                settings.getId(),
                settings.getCompany().getId(),
                settings.getFuelPaymentDay()
        );
    }
}