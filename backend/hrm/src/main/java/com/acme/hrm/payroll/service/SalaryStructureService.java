package com.acme.hrm.payroll.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.payroll.domain.CompanyPayrollSettings;
import com.acme.hrm.payroll.domain.EmployeeAllowance;
import com.acme.hrm.payroll.domain.EmployeeSalaryStructure;
import com.acme.hrm.payroll.dto.CustomAllowanceDto;
import com.acme.hrm.payroll.dto.SalaryStructureRequest;
import com.acme.hrm.payroll.dto.SalaryStructureResponse;
import com.acme.hrm.payroll.repository.EmployeeAllowanceRepository;
import com.acme.hrm.payroll.repository.EmployeeSalaryStructureRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SalaryStructureService {

    private final EmployeeSalaryStructureRepository structureRepo;
    private final EmployeeRepository employeeRepository;
    private final CompanyPayrollSettingsService settingsService;
    private final EmployeeAllowanceRepository allowanceRepo;

    // 🆕 System එකෙන් එන Allowances වල නම් (මේවා Custom විදිහට ආයේ add කරන්න බැහැ)
    private static final Set<String> SYSTEM_ALLOWANCE_NAMES = Set.of(
            "basic salary", "basic",
            "hra", "house rent", "house rent allowance", "house",
            "transport", "transport allowance",
            "fuel", "fuel allowance"
    );

    @Transactional
    public SalaryStructureResponse save(Long employeeId, SalaryStructureRequest req) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        EmployeeSalaryStructure structure = structureRepo.findByEmployeeId(employeeId)
                .orElseGet(() -> EmployeeSalaryStructure.builder()
                        .employee(employee)
                        .build());

        structure.setBasicSalary(nvl(req.basicSalary()));
        structure.setHra(nvl(req.hra()));
        structure.setTransportAllowance(nvl(req.transportAllowance()));
        structure.setOtherAllowances(nvl(req.otherAllowances()));

        structure.setOtEligible(req.otEligible());
        structure.setSalaryOnHold(req.isSalaryOnHold());
        structure.setFuelAllowanceOnHold(req.isFuelAllowanceOnHold());

        structure.setWelfare(BigDecimal.ZERO);
        structure.setEffectiveFrom(req.effectiveFrom());
        structure.setNotes(req.notes());

        EmployeeSalaryStructure saved = structureRepo.save(structure);

        // Custom Allowances සේව් කිරීමේ ලොජික් එක
        List<EmployeeAllowance> existingAllowances = allowanceRepo.findByEmployeeIdAndDeletedFalse(employeeId);

        // පරණ ඒවා අයින් කිරීම (Soft delete)
        for (EmployeeAllowance old : existingAllowances) {
            old.setDeleted(true);
            allowanceRepo.save(old);
        }

        // 🆕 වැදගත්: Duplicate අල්ලන්න සහ System Allowances අල්ලන්න Set එකක් හදාගමු
        Set<String> processedNames = new HashSet<>();

        // අලුත් ඒවා Save කිරීම
        if (req.customAllowances() != null) {
            for (CustomAllowanceDto dto : req.customAllowances()) {
                // නමක් නැත්නම් හෝ හිස් නම් ඒක skip කරනවා
                if (dto.allowanceName() == null || dto.allowanceName().trim().isEmpty()) {
                    continue;
                }

                String normalizedName = dto.allowanceName().trim().toLowerCase();

                // 🛑 1. System Allowance එකක්ද කියලා බලනවා
                if (SYSTEM_ALLOWANCE_NAMES.contains(normalizedName)) {
                    throw new RuntimeException("Invalid Allowance: '" + dto.allowanceName() +
                            "' is a System Allowance. You cannot add it as a Custom Allowance.");
                }

                // 🛑 2. එකම Allowance එක දෙපාරක් දාලා තියෙනවද කියලා බලනවා (Double payment block)
                if (!processedNames.add(normalizedName)) {
                    throw new RuntimeException("Duplicate Allowance: You have added '" +
                            dto.allowanceName() + "' multiple times.");
                }

                EmployeeAllowance newAllowance = EmployeeAllowance.builder()
                        .employee(employee)
                        .allowanceName(dto.allowanceName())
                        .amount(dto.amount())
                        .paymentDay(dto.paymentDay())
                        .isOnHold(dto.isOnHold())
                        .isActive(true)
                        .build();
                allowanceRepo.save(newAllowance);
            }
        }

        // අලුත් ලිස්ට් එක ආපහු ගන්නවා Response එකට යවන්න
        List<EmployeeAllowance> updatedAllowances = allowanceRepo.findByEmployeeIdAndDeletedFalse(employeeId);
        return mapToResponse(saved, updatedAllowances);
    }

    @Transactional(readOnly = true)
    public SalaryStructureResponse getByEmployee(Long employeeId) {
        EmployeeSalaryStructure s = structureRepo.findByEmployeeId(employeeId)
                .orElseThrow(() -> new RuntimeException("No salary structure for this employee"));

        List<EmployeeAllowance> allowances = allowanceRepo.findByEmployeeIdAndDeletedFalse(employeeId);
        return mapToResponse(s, allowances);
    }

    @Transactional(readOnly = true)
    public SalaryStructureResponse getMySalary() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) throw new RuntimeException("User is not linked to an employee.");
        return getByEmployee(employeeId);
    }

    @Transactional
    public void delete(Long employeeId) {
        structureRepo.findByEmployeeId(employeeId).ifPresent(s -> {
            s.setDeleted(true);
            structureRepo.save(s);
        });
    }

    private SalaryStructureResponse mapToResponse(EmployeeSalaryStructure s, List<EmployeeAllowance> allowances) {
        Long companyId = s.getEmployee().getCompany().getId();
        CompanyPayrollSettings settings = settingsService.getOrDefault(companyId);

        BigDecimal basic = nvl(s.getBasicSalary());
        BigDecimal hra = nvl(s.getHra());
        BigDecimal transport = nvl(s.getTransportAllowance());
        BigDecimal other = nvl(s.getOtherAllowances());

        // Hold නොකරපු Custom Allowances විතරක් Total එකට එකතු කරනවා
        BigDecimal customTotal = allowances.stream()
                .filter(a -> !a.isOnHold())
                .map(EmployeeAllowance::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal gross = basic.add(hra).add(transport).add(other).add(customTotal);

        BigDecimal epfEmpRate = settings.getEpfEmployeeRate();
        BigDecimal epfEmpyerRate = settings.getEpfEmployerRate();
        BigDecimal etfEmpyerRate = settings.getEtfEmployerRate();
        BigDecimal welfareDeduction = settings.getWelfareDeduction();
        BigDecimal welfareEmployer = settings.getWelfareEmployerContribution();

        BigDecimal epfEmpRateDec = epfEmpRate.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
        BigDecimal epfEmpyerRateDec = epfEmpyerRate.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
        BigDecimal etfEmpyerRateDec = etfEmpyerRate.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);

        BigDecimal epfEmployee = basic.multiply(epfEmpRateDec).setScale(2, RoundingMode.HALF_UP);
        BigDecimal epfEmployer = basic.multiply(epfEmpyerRateDec).setScale(2, RoundingMode.HALF_UP);
        BigDecimal etfEmployer = basic.multiply(etfEmpyerRateDec).setScale(2, RoundingMode.HALF_UP);

        BigDecimal netPay = gross.subtract(epfEmployee).subtract(welfareDeduction);
        BigDecimal ctc = gross.add(epfEmployer).add(etfEmployer).add(welfareEmployer);

        List<CustomAllowanceDto> allowanceDtos = allowances.stream()
                .map(a -> new CustomAllowanceDto(
                        a.getAllowanceName(),
                        a.getAmount(),
                        a.getPaymentDay(),
                        a.isOnHold()
                ))
                .collect(Collectors.toList());

        return new SalaryStructureResponse(
                s.getId(),
                s.getEmployee().getId(),
                s.getEmployee().getFirstName() + " " + s.getEmployee().getLastName(),
                s.getEmployee().getEmpNo(),
                basic,
                hra,
                transport,
                other,
                s.isOtEligible(),
                s.isSalaryOnHold(),
                s.isFuelAllowanceOnHold(),
                allowanceDtos,
                epfEmpRate, epfEmpyerRate, etfEmpyerRate,
                welfareDeduction, welfareEmployer,
                gross,
                epfEmployee, epfEmployer, etfEmployer,
                netPay, ctc,
                s.getEffectiveFrom(),
                s.getNotes()
        );
    }

    private BigDecimal nvl(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
}