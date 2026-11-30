package com.acme.hrm.payroll.service;

import com.acme.hrm.attendance.domain.Attendance;
import com.acme.hrm.attendance.domain.Holiday;
import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.attendance.repository.HolidayRepository;
import com.acme.hrm.common.service.EmailService;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.fleet.domain.EmployeeFuelSetting;
import com.acme.hrm.fleet.repository.EmployeeFuelSettingRepository;
import com.acme.hrm.fleet.service.FuelAllowanceService;
import com.acme.hrm.leave.domain.CompanyLeaveSettings;
import com.acme.hrm.leave.domain.LeaveRequest;
import com.acme.hrm.leave.repository.CompanyLeaveSettingsRepository;
import com.acme.hrm.leave.repository.LeaveRequestRepository;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.payroll.domain.*;
import com.acme.hrm.payroll.dto.*;
import com.acme.hrm.payroll.repository.*;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PayrollRunService {

    private final PayrollRunRepository runRepo;
    private final PayslipRepository payslipRepo;
    private final EmployeeSalaryStructureRepository structureRepo;
    private final EmployeeRepository employeeRepository;
    private final CompanyRepository companyRepository;
    private final CompanyPayrollSettingsService settingsService;
    private final EmployeeLoanRepository loanRepo;
    private final CustomDeductionRepository deductionRepo;
    private final OvertimeEntryRepository otRepo;
    private final EmployeeAllowanceRepository allowanceRepo;
    private final CompanyService companyService;
    private final EmailService emailService;
    private final FuelAllowanceService fuelAllowanceService;
    private final EmployeeFuelSettingRepository fuelSettingRepo;
    private final AttendanceRepository attendanceRepo;
    private final LeaveRequestRepository leaveRequestRepo;
    private final HolidayRepository holidayRepo;
    private final CompanyLeaveSettingsRepository companyLeaveSettingsRepo;
    private final PlatformTransactionManager transactionManager;

    @Transactional(readOnly = true)
    public List<PayrollRunResponse> getAll() {
        if (SecurityUtils.isSuperAdmin()) {
            return runRepo.findAllByOrderByPeriodYearDescPeriodMonthDesc()
                    .stream().map(this::toResponse).toList();
        }

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        return runRepo.findAllByOrderByPeriodYearDescPeriodMonthDesc().stream()
                .filter(r -> r.getCompany() != null && allowedCompanyIds.contains(r.getCompany().getId()))
                .map(this::toResponse).toList();
    }

    @Transactional
    public void removeSalaryHold(Long structureId) {
        EmployeeSalaryStructure structure = structureRepo.findById(structureId)
                .orElseThrow(() -> new RuntimeException("Salary Structure not found"));

        if (!structure.isSalaryOnHold()) {
            throw new RuntimeException("This salary structure is not on hold.");
        }

        structure.setSalaryOnHold(false);
        structureRepo.save(structure);
    }

    @Transactional
    public PayrollRunResponse generate(GeneratePayrollRequest req) {
        int runDay = req.runForPaymentDay() != null ? req.runForPaymentDay() : 0;

        java.util.Optional<Long> existingRunIdOpt =
                runRepo.findAnyPayrollRunId(req.companyId(), req.periodYear(), req.periodMonth(), runDay);

        PayrollRun run;

        if (existingRunIdOpt.isPresent()) {
            Long existingRunId = existingRunIdOpt.get();
            int restored = runRepo.restoreSoftDeletedRun(existingRunId);

            if (restored == 0) {
                throw new RuntimeException("Payroll already exists for " + req.periodYear() + "-" + req.periodMonth() + " (Run Day: " + runDay + ")");
            }

            PayrollRun existingRun = runRepo.findById(existingRunId).orElseThrow(() -> new RuntimeException("Unable to restore existing payroll run."));
            existingRun.setStatus("DRAFT");
            existingRun.setTotalGross(BigDecimal.ZERO);
            existingRun.setTotalDeductions(BigDecimal.ZERO);
            existingRun.setTotalNet(BigDecimal.ZERO);
            existingRun.setTotalEmployees(0);
            existingRun.setGeneratedBy(SecurityUtils.getCurrentUser().getUsername());
            existingRun.setGeneratedAt(LocalDateTime.now());
            existingRun.setApprovedBy(null);
            existingRun.setApprovedAt(null);
            existingRun.setNotes(req.notes());
            existingRun.setApplyLateDeductions(Boolean.TRUE.equals(req.applyLateDeductions()));
            existingRun.setApplyAbsentDeductions(Boolean.TRUE.equals(req.applyAbsentDeductions()));
            existingRun.setApplyOofDeductions(Boolean.TRUE.equals(req.applyOofDeductions()));

            payslipRepo.deleteAll(payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(existingRun.getId()));
            run = runRepo.save(existingRun);

        } else {
            Company company = companyRepository.findById(req.companyId()).orElseThrow(() -> new RuntimeException("Company not found"));
            run = PayrollRun.builder()
                    .company(company).periodYear(req.periodYear()).periodMonth(req.periodMonth())
                    .status("DRAFT").generatedBy(SecurityUtils.getCurrentUser().getUsername())
                    .generatedAt(LocalDateTime.now()).notes(req.notes())
                    .applyLateDeductions(Boolean.TRUE.equals(req.applyLateDeductions()))
                    .applyAbsentDeductions(Boolean.TRUE.equals(req.applyAbsentDeductions()))
                    .applyOofDeductions(Boolean.TRUE.equals(req.applyOofDeductions()))
                    .runForPaymentDay(runDay).build();
            run = runRepo.save(run);
        }

        Company company = companyRepository.findById(req.companyId()).orElseThrow(() -> new RuntimeException("Company not found"));
        List<Employee> employees = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive())
                .filter(e -> e.getCompany() != null && e.getCompany().getId().equals(req.companyId()))
                .toList();
        CompanyPayrollSettings settings = settingsService.getOrDefault(req.companyId());

        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalDeductions = BigDecimal.ZERO;
        BigDecimal totalNet = BigDecimal.ZERO;
        int employeeCount = 0;

        boolean hasEditedData = req.payrollData() != null && !req.payrollData().isEmpty();

        if (hasEditedData) {
            for (PayrollPreviewDto dto : req.payrollData()) {
                if (dto.isSalaryOnHold()) continue;
                Employee emp = employeeRepository.findById(dto.employeeId()).orElse(null);
                if (emp == null) continue;

                Payslip ps = buildEditedPayslip(run, emp, dto, settings);
                if (ps != null) {
                    payslipRepo.save(ps);
                    totalGross = totalGross.add(ps.getGrossSalary());
                    totalDeductions = totalDeductions.add(ps.getTotalDeductions());
                    totalNet = totalNet.add(ps.getNetPay());
                    employeeCount++;
                }
            }
        } else {
            for (Employee emp : employees) {
                EmployeeSalaryStructure structure = structureRepo.findByEmployeeId(emp.getId()).orElse(null);
                if (structure == null || structure.isSalaryOnHold()) continue;

                Payslip ps = buildPayslip(run, emp, structure, settings);
                if (ps != null) {
                    payslipRepo.save(ps);
                    totalGross = totalGross.add(ps.getGrossSalary());
                    totalDeductions = totalDeductions.add(ps.getTotalDeductions());
                    totalNet = totalNet.add(ps.getNetPay());
                    employeeCount++;
                }
            }
        }

        if (employeeCount == 0) throw new RuntimeException("No valid payslips found for this run.");

        run.setTotalGross(totalGross);
        run.setTotalDeductions(totalDeductions);
        run.setTotalNet(totalNet);
        run.setTotalEmployees(employeeCount);
        runRepo.save(run);

        return toResponse(run);
    }

    @Transactional
    public PayrollRunResponse generateForSelectedEmployees(GenerateSelectedPayrollRequest req) {
        int runDay = req.runForPaymentDay() != null ? req.runForPaymentDay() : 0;

        Company company = companyRepository.findById(req.companyId()).orElseThrow(() -> new RuntimeException("Company not found"));
        PayrollRun savedRun = runRepo.findAnyByCompanyIdAndPeriodYearAndPeriodMonthAndRunForPaymentDay(
                req.companyId(), req.periodYear(), req.periodMonth(), runDay).orElse(null);

        if (savedRun != null && savedRun.isDeleted()) {
            int restored = runRepo.restoreSoftDeletedRun(savedRun.getId());
            if (restored == 1) {
                savedRun.setDeleted(false);
                savedRun.setStatus("DRAFT");
                savedRun.setTotalGross(BigDecimal.ZERO);
                savedRun.setTotalDeductions(BigDecimal.ZERO);
                savedRun.setTotalNet(BigDecimal.ZERO);
                savedRun.setTotalEmployees(0);
                savedRun.setGeneratedBy(SecurityUtils.getCurrentUser().getUsername());
                savedRun.setGeneratedAt(LocalDateTime.now());
                savedRun.setApprovedBy(null);
                savedRun.setApprovedAt(null);
                savedRun = runRepo.save(savedRun);
            } else {
                throw new RuntimeException("Failed to restore existing payroll run.");
            }
        }

        CompanyPayrollSettings settings = settingsService.getOrDefault(req.companyId());

        if (savedRun == null) {
            savedRun = PayrollRun.builder()
                    .company(company).periodYear(req.periodYear()).periodMonth(req.periodMonth())
                    .status("DRAFT").generatedBy(SecurityUtils.getCurrentUser().getUsername())
                    .generatedAt(LocalDateTime.now()).notes("Supplemental Run for selected employees")
                    .applyLateDeductions(Boolean.TRUE.equals(req.applyLateDeductions()))
                    .applyAbsentDeductions(Boolean.TRUE.equals(req.applyAbsentDeductions()))
                    .applyOofDeductions(Boolean.TRUE.equals(req.applyOofDeductions()))
                    .runForPaymentDay(runDay).build();
            savedRun = runRepo.save(savedRun);
        } else {
            if (!"DRAFT".equals(savedRun.getStatus())) {
                throw new RuntimeException("Payroll run for this period is already " + savedRun.getStatus() + ". Cannot add more employees.");
            }
        }

        final BigDecimal[] totals = new BigDecimal[]{nvl(savedRun.getTotalGross()), nvl(savedRun.getTotalDeductions()), nvl(savedRun.getTotalNet())};
        final int[] empCount = new int[]{savedRun.getTotalEmployees() != null ? savedRun.getTotalEmployees() : 0};
        final PayrollRun finalRun = savedRun;

        List<Payslip> existingPayslips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(savedRun.getId());
        Set<Long> processedEmpIds = existingPayslips.stream().map(ps -> ps.getEmployee().getId()).collect(Collectors.toSet());

        TransactionTemplate txTemplate = new TransactionTemplate(transactionManager);
        txTemplate.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        for (Long empId : req.employeeIds()) {
            if (processedEmpIds.contains(empId)) continue;
            Employee emp = employeeRepository.findById(empId).orElse(null);
            if (emp == null || emp.isDeleted() || !emp.isActive()) continue;

            EmployeeSalaryStructure structure = structureRepo.findByEmployeeId(emp.getId()).orElse(null);
            if (structure == null || structure.isSalaryOnHold()) continue;

            try {
                txTemplate.executeWithoutResult(status -> {
                    Payslip ps = buildPayslip(finalRun, emp, structure, settings);
                    if (ps != null) {
                        payslipRepo.save(ps);
                        totals[0] = totals[0].add(ps.getGrossSalary());
                        totals[1] = totals[1].add(ps.getTotalDeductions());
                        totals[2] = totals[2].add(ps.getNetPay());
                        empCount[0]++;
                    }
                });
            } catch (Exception e) {
                System.err.println("Failed to generate payslip for employee " + emp.getEmpNo() + ": " + e.getMessage());
            }
        }

        savedRun.setTotalGross(totals[0]);
        savedRun.setTotalDeductions(totals[1]);
        savedRun.setTotalNet(totals[2]);
        savedRun.setTotalEmployees(empCount[0]);
        runRepo.save(savedRun);
        return toResponse(savedRun);
    }

    private Payslip buildEditedPayslip(PayrollRun run, Employee emp, PayrollPreviewDto dto, CompanyPayrollSettings settings) {
        EmployeeSalaryStructure struct = structureRepo.findByEmployeeId(emp.getId()).orElse(null);
        if (struct == null) return null;

        boolean isAllowanceRun = run.getRunForPaymentDay() != null && run.getRunForPaymentDay() > 0;
        BigDecimal basic = isAllowanceRun ? BigDecimal.ZERO : nvl(dto.basicSalary());
        BigDecimal allowances = nvl(dto.allowances());
        BigDecimal otPay = isAllowanceRun ? BigDecimal.ZERO : nvl(dto.overtimeAmount());
        BigDecimal bonus = isAllowanceRun ? BigDecimal.ZERO : nvl(dto.bonus());

        // 🆕 Period Calculation
        LocalDate[] period = getPayrollPeriod(run.getPeriodYear(), run.getPeriodMonth(), settings);

        BigDecimal fuelAllowance = BigDecimal.ZERO;
        if (!isAllowanceRun && !struct.isFuelAllowanceOnHold()) {
            List<EmployeeAllowance> fuelAllowances = allowanceRepo.findByEmployeeIdAndDeletedFalse(emp.getId()).stream()
                    .filter(a -> a.getAllowanceName() != null && a.getAllowanceName().toLowerCase().contains("fuel"))
                    .filter(a -> !a.isOnHold()).filter(a -> a.getPaymentDay() == null || a.getPaymentDay() == 0).toList();
            fuelAllowance = fuelAllowances.stream().map(a -> nvl(a.getAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);

            EmployeeFuelSetting fuelSetting = fuelSettingRepo.findByEmployeeId(emp.getId()).orElse(null);
            if (fuelSetting != null && !"NONE".equals(fuelSetting.getAllowanceType()) && (fuelSetting.getPaymentDay() == null || fuelSetting.getPaymentDay() == 0)) {
                BigDecimal fleetFuel = fuelAllowanceService.calculateAllowanceForPeriod(emp.getId(), period[0], period[1]);
                if (fleetFuel != null) fuelAllowance = fuelAllowance.add(fleetFuel);
            }
        }

        BigDecimal gross = basic.add(allowances).add(otPay).add(bonus);

        BigDecimal lateDeduction = BigDecimal.ZERO, absentDeduction = BigDecimal.ZERO, oofDeduction = BigDecimal.ZERO;
        BigDecimal epfEmployee = BigDecimal.ZERO, epfEmployer = BigDecimal.ZERO, etfEmployer = BigDecimal.ZERO;
        BigDecimal welfareDed = BigDecimal.ZERO, welfareEmpyer = BigDecimal.ZERO;
        BigDecimal loanDeductionTotal = BigDecimal.ZERO, manualDeductions = BigDecimal.ZERO, payeTax = BigDecimal.ZERO;

        if (!isAllowanceRun) {
            if (run.isApplyLateDeductions() || run.isApplyAbsentDeductions() || run.isApplyOofDeductions()) {
                AttendanceDeductions calc = calculateAttendanceDeductions(emp, period[0], period[1], run.getCompany().getId(),
                        run.isApplyLateDeductions(), run.isApplyAbsentDeductions(), run.isApplyOofDeductions(), settings, basic);
                lateDeduction = calc.lateDeduction(); absentDeduction = calc.absentDeduction(); oofDeduction = calc.oofDeduction();
            }

            epfEmployee = basic.multiply(nvl(settings.getEpfEmployeeRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            epfEmployer = basic.multiply(nvl(settings.getEpfEmployerRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            etfEmployer = basic.multiply(nvl(settings.getEtfEmployerRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

            boolean tierMatched = false;
            if (settings.getWelfareTiers() != null && !settings.getWelfareTiers().isEmpty()) {
                for (WelfareTier tier : settings.getWelfareTiers()) {
                    if (basic.compareTo(nvl(tier.getMinSalary())) >= 0 && (tier.getMaxSalary() == null || basic.compareTo(tier.getMaxSalary()) <= 0)) {
                        welfareDed = basic.multiply(nvl(tier.getEmployeeRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                        welfareEmpyer = basic.multiply(nvl(tier.getEmployerRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                        tierMatched = true; break;
                    }
                }
            }
            if (!tierMatched) {
                welfareDed = nvl(settings.getWelfareDeduction());
                welfareEmpyer = nvl(settings.getWelfareEmployerContribution());
            }

            for (EmployeeLoan loan : loanRepo.findByEmployeeIdAndStatus(emp.getId(), "ACTIVE")) {
                BigDecimal deductAmount = nvl(loan.getMonthlyInstallment());
                if (nvl(loan.getRemainingAmount()).compareTo(deductAmount) < 0) deductAmount = nvl(loan.getRemainingAmount());
                loanDeductionTotal = loanDeductionTotal.add(deductAmount);
                loan.setRemainingAmount(nvl(loan.getRemainingAmount()).subtract(deductAmount));
                if (loan.getRemainingAmount().compareTo(BigDecimal.ZERO) <= 0) loan.setStatus("COMPLETED");
                loanRepo.save(loan);
            }

            manualDeductions = nvl(dto.manualDeductions());
            for (CustomDeduction ded : deductionRepo.findByEmployeeIdAndTargetMonthAndTargetYearAndStatus(emp.getId(), run.getPeriodMonth(), run.getPeriodYear(), "PENDING")) {
                ded.setStatus("APPLIED"); deductionRepo.save(ded);
            }
            payeTax = calculatePayeTax(gross.subtract(epfEmployee));
        }

        BigDecimal totalDeductions = epfEmployee.add(welfareDed).add(loanDeductionTotal).add(manualDeductions).add(payeTax).add(lateDeduction).add(absentDeduction).add(oofDeduction);
        BigDecimal netPay = gross.subtract(totalDeductions);
        BigDecimal ctc = gross.add(epfEmployer).add(etfEmployer).add(welfareEmpyer);

        return Payslip.builder()
                .payrollRun(run).employee(emp).empNo(emp.getEmpNo()).employeeName(emp.getFirstName() + " " + emp.getLastName())
                .designation(emp.getDesignation() != null ? emp.getDesignation().getName() : null).department(emp.getDepartment() != null ? emp.getDepartment().getName() : null)
                .basicSalary(basic).hra(BigDecimal.ZERO).transportAllowance(BigDecimal.ZERO).otherAllowances(allowances.add(bonus).subtract(fuelAllowance))
                .fuelAllowance(fuelAllowance).overtimePay(otPay).grossSalary(gross).epfEmployee(epfEmployee).welfareDeduction(welfareDed)
                .loanDeduction(loanDeductionTotal).customDeduction(manualDeductions).customDeductionNotes(isAllowanceRun ? "Allowance Run" : "Edited by HR")
                .payeTax(payeTax).totalDeductions(totalDeductions).netPay(netPay).epfEmployer(epfEmployer).etfEmployer(etfEmployer).welfareEmployer(welfareEmpyer)
                .costToCompany(ctc).epfEmployeeRate(settings.getEpfEmployeeRate()).epfEmployerRate(settings.getEpfEmployerRate()).etfEmployerRate(settings.getEtfEmployerRate())
                .lateDeduction(lateDeduction).absentDeduction(absentDeduction).oofDeduction(oofDeduction).paid(false).build();
    }

    private Payslip buildPayslip(PayrollRun run, Employee emp, EmployeeSalaryStructure struct, CompanyPayrollSettings settings) {
        boolean isAllowanceRun = run.getRunForPaymentDay() != null && run.getRunForPaymentDay() > 0;

        List<EmployeeAllowance> customAllowances = allowanceRepo.findByEmployeeIdAndDeletedFalse(emp.getId()).stream()
                .filter(EmployeeAllowance::isActive).filter(a -> !a.isOnHold()).toList();

        EmployeeFuelSetting fuelSetting = fuelSettingRepo.findByEmployeeId(emp.getId()).orElse(null);
        LocalDate[] period = getPayrollPeriod(run.getPeriodYear(), run.getPeriodMonth(), settings);

        // ==========================================
        // 🆕 ALLOWANCE RUN LOGIC (10th, 15th, 25th)
        // ==========================================
        if (isAllowanceRun) {
            BigDecimal totalAllowances = BigDecimal.ZERO;

            List<EmployeeAllowance> runDayAllowances = customAllowances.stream()
                    .filter(a -> a.getPaymentDay() != null && a.getPaymentDay().equals(run.getRunForPaymentDay())).toList();
            for (EmployeeAllowance a : runDayAllowances) {
                totalAllowances = totalAllowances.add(nvl(a.getAmount()));
            }

            if (fuelSetting != null && !"NONE".equals(fuelSetting.getAllowanceType()) && fuelSetting.getPaymentDay() != null && fuelSetting.getPaymentDay().equals(run.getRunForPaymentDay())) {
                BigDecimal fuelAmt = fuelAllowanceService.calculateAllowanceForPeriod(emp.getId(), period[0], period[1]);
                if (fuelAmt != null && fuelAmt.compareTo(BigDecimal.ZERO) > 0) {
                    totalAllowances = totalAllowances.add(fuelAmt);
                }
            }

            if (totalAllowances.compareTo(BigDecimal.ZERO) == 0) {
                return null;
            }

            return Payslip.builder()
                    .payrollRun(run).employee(emp).empNo(emp.getEmpNo()).employeeName(emp.getFirstName() + " " + emp.getLastName())
                    .designation(emp.getDesignation() != null ? emp.getDesignation().getName() : null).department(emp.getDepartment() != null ? emp.getDepartment().getName() : null)
                    .basicSalary(BigDecimal.ZERO).hra(BigDecimal.ZERO).transportAllowance(BigDecimal.ZERO).otherAllowances(totalAllowances)
                    .fuelAllowance(BigDecimal.ZERO).overtimePay(BigDecimal.ZERO).grossSalary(totalAllowances).epfEmployee(BigDecimal.ZERO).welfareDeduction(BigDecimal.ZERO)
                    .loanDeduction(BigDecimal.ZERO).customDeduction(BigDecimal.ZERO).payeTax(BigDecimal.ZERO).totalDeductions(BigDecimal.ZERO).netPay(totalAllowances)
                    .epfEmployer(BigDecimal.ZERO).etfEmployer(BigDecimal.ZERO).welfareEmployer(BigDecimal.ZERO).costToCompany(totalAllowances)
                    .lateDeduction(BigDecimal.ZERO).absentDeduction(BigDecimal.ZERO).oofDeduction(BigDecimal.ZERO).paid(false).build();
        }

        // ==========================================
        // STANDARD PAYROLL LOGIC (Full Payroll)
        // ==========================================
        BigDecimal basic = nvl(struct.getBasicSalary());
        BigDecimal hra = nvl(struct.getHra());
        BigDecimal transport = nvl(struct.getTransportAllowance());
        BigDecimal other = nvl(struct.getOtherAllowances());

        BigDecimal customAllowancesTotal = customAllowances.stream()
                .filter(a -> a.getPaymentDay() == null || a.getPaymentDay() == 0)
                .map(a -> nvl(a.getAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal fuelAllowance = BigDecimal.ZERO;
        BigDecimal customFuelAmount = BigDecimal.ZERO;

        if (!struct.isFuelAllowanceOnHold()) {
            List<EmployeeAllowance> fuelAllowances = customAllowances.stream()
                    .filter(a -> a.getAllowanceName() != null && a.getAllowanceName().toLowerCase().contains("fuel"))
                    .filter(a -> a.getPaymentDay() == null || a.getPaymentDay() == 0).toList();

            customFuelAmount = fuelAllowances.stream().map(a -> nvl(a.getAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
            fuelAllowance = fuelAllowance.add(customFuelAmount);

            if (fuelSetting != null && !"NONE".equals(fuelSetting.getAllowanceType()) && (fuelSetting.getPaymentDay() == null || fuelSetting.getPaymentDay() == 0)) {
                BigDecimal fleetFuel = fuelAllowanceService.calculateAllowanceForPeriod(emp.getId(), period[0], period[1]);
                if (fleetFuel != null) fuelAllowance = fuelAllowance.add(fleetFuel);
            }
        }

        BigDecimal nonFuelCustomAllowances = customAllowancesTotal.subtract(customFuelAmount);
        BigDecimal baseGross = basic.add(hra).add(transport).add(other).add(nonFuelCustomAllowances);

        BigDecimal otPay = BigDecimal.ZERO;
        if (struct.isOtEligible()) {
            // 🆕 OT හොයන්නේ period[0] ඉඳන් period[1] වෙනකන්
            List<OvertimeEntry> otList = new ArrayList<>();

            // පෙර මාසයේ සහ මේ මාසයේ OT ටික අරගන්නවා
            int prevMonth = run.getPeriodMonth() == 1 ? 12 : run.getPeriodMonth() - 1;
            int prevYear = run.getPeriodMonth() == 1 ? run.getPeriodYear() - 1 : run.getPeriodYear();

            otList.addAll(otRepo.findAllByEmployeeIdAndPeriodYearAndPeriodMonthAndStatus(emp.getId(), prevYear, prevMonth, "APPROVED"));
            otList.addAll(otRepo.findAllByEmployeeIdAndPeriodYearAndPeriodMonthAndStatus(emp.getId(), run.getPeriodYear(), run.getPeriodMonth(), "APPROVED"));

            // අපේ දවස් වලට Filter කරගන්නවා
            BigDecimal totalOtHours = otList.stream()
                    .filter(ot -> {
                        LocalDate otDate = ot.getOtDate();
                        return otDate != null && !otDate.isBefore(period[0]) && !otDate.isAfter(period[1]);
                    })
                    .map(OvertimeEntry::getHours)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            if (totalOtHours.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal otDivisor = new BigDecimal("240");
                if (emp.getShift() != null) {
                    BigDecimal calcDivisor = emp.getShift().calculateMonthlyOtDivisor();
                    if (calcDivisor != null && calcDivisor.compareTo(BigDecimal.ZERO) > 0) otDivisor = calcDivisor;
                } else if (settings.getOtDivisor() != null && settings.getOtDivisor().compareTo(BigDecimal.ZERO) > 0) {
                    otDivisor = settings.getOtDivisor();
                }
                otPay = basic.divide(otDivisor, 4, RoundingMode.HALF_UP).multiply(totalOtHours).multiply(nvl(settings.getOtMultiplier())).setScale(2, RoundingMode.HALF_UP);
            }
        }

        BigDecimal gross = baseGross.add(otPay).add(fuelAllowance);

        BigDecimal lateDeduction = BigDecimal.ZERO, absentDeduction = BigDecimal.ZERO, oofDeduction = BigDecimal.ZERO;
        BigDecimal epfEmployee = BigDecimal.ZERO, epfEmployer = BigDecimal.ZERO, etfEmployer = BigDecimal.ZERO;
        BigDecimal welfareDed = BigDecimal.ZERO, welfareEmpyer = BigDecimal.ZERO;
        BigDecimal loanDeductionTotal = BigDecimal.ZERO, customDeductionTotal = BigDecimal.ZERO, payeTax = BigDecimal.ZERO;

        if (run.isApplyLateDeductions() || run.isApplyAbsentDeductions() || run.isApplyOofDeductions()) {
            AttendanceDeductions calc = calculateAttendanceDeductions(emp, period[0], period[1], run.getCompany().getId(),
                    run.isApplyLateDeductions(), run.isApplyAbsentDeductions(), run.isApplyOofDeductions(), settings, basic);
            lateDeduction = calc.lateDeduction(); absentDeduction = calc.absentDeduction(); oofDeduction = calc.oofDeduction();
        }

        epfEmployee = basic.multiply(nvl(settings.getEpfEmployeeRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        epfEmployer = basic.multiply(nvl(settings.getEpfEmployerRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        etfEmployer = basic.multiply(nvl(settings.getEtfEmployerRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        boolean tierMatched = false;
        if (settings.getWelfareTiers() != null && !settings.getWelfareTiers().isEmpty()) {
            for (WelfareTier tier : settings.getWelfareTiers()) {
                if (basic.compareTo(nvl(tier.getMinSalary())) >= 0 && (tier.getMaxSalary() == null || basic.compareTo(tier.getMaxSalary()) <= 0)) {
                    welfareDed = basic.multiply(nvl(tier.getEmployeeRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                    welfareEmpyer = basic.multiply(nvl(tier.getEmployerRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                    tierMatched = true; break;
                }
            }
        }
        if (!tierMatched) {
            welfareDed = nvl(settings.getWelfareDeduction());
            welfareEmpyer = nvl(settings.getWelfareEmployerContribution());
        }

        for (EmployeeLoan loan : loanRepo.findByEmployeeIdAndStatus(emp.getId(), "ACTIVE")) {
            BigDecimal deductAmount = nvl(loan.getMonthlyInstallment());
            if (nvl(loan.getRemainingAmount()).compareTo(deductAmount) < 0) deductAmount = nvl(loan.getRemainingAmount());
            loanDeductionTotal = loanDeductionTotal.add(deductAmount);
            loan.setRemainingAmount(nvl(loan.getRemainingAmount()).subtract(deductAmount));
            if (loan.getRemainingAmount().compareTo(BigDecimal.ZERO) <= 0) loan.setStatus("COMPLETED");
            loanRepo.save(loan);
        }

        for (CustomDeduction ded : deductionRepo.findByEmployeeIdAndTargetMonthAndTargetYearAndStatus(emp.getId(), run.getPeriodMonth(), run.getPeriodYear(), "PENDING")) {
            customDeductionTotal = customDeductionTotal.add(nvl(ded.getAmount()));
            ded.setStatus("APPLIED"); deductionRepo.save(ded);
        }

        payeTax = calculatePayeTax(gross.subtract(epfEmployee));

        BigDecimal totalDeductions = epfEmployee.add(welfareDed).add(loanDeductionTotal).add(customDeductionTotal).add(payeTax).add(lateDeduction).add(absentDeduction).add(oofDeduction);
        BigDecimal netPay = gross.subtract(totalDeductions);
        BigDecimal ctc = gross.add(epfEmployer).add(etfEmployer).add(welfareEmpyer);

        return Payslip.builder()
                .payrollRun(run).employee(emp).empNo(emp.getEmpNo()).employeeName(emp.getFirstName() + " " + emp.getLastName())
                .designation(emp.getDesignation() != null ? emp.getDesignation().getName() : null).department(emp.getDepartment() != null ? emp.getDepartment().getName() : null)
                .basicSalary(basic).hra(hra).transportAllowance(transport).otherAllowances(other.add(nonFuelCustomAllowances))
                .fuelAllowance(fuelAllowance).overtimePay(otPay).grossSalary(gross).epfEmployee(epfEmployee).welfareDeduction(welfareDed)
                .loanDeduction(loanDeductionTotal).customDeduction(customDeductionTotal)
                .lateDeduction(lateDeduction).absentDeduction(absentDeduction).oofDeduction(oofDeduction)
                .payeTax(payeTax).totalDeductions(totalDeductions).netPay(netPay)
                .epfEmployer(epfEmployer).etfEmployer(etfEmployer).welfareEmployer(welfareEmpyer).costToCompany(ctc)
                .epfEmployeeRate(settings.getEpfEmployeeRate()).epfEmployerRate(settings.getEpfEmployerRate()).etfEmployerRate(settings.getEtfEmployerRate())
                .paid(false).build();
    }

    @Transactional(readOnly = true)
    public List<PayrollPreviewDto> getPreviewData(Long companyId, Integer year, Integer month,
                                                  Integer runForPaymentDay, Boolean applyLateDeductions,
                                                  Boolean applyAbsentDeductions, Boolean applyOofDeductions) {
        CompanyPayrollSettings settings = settingsService.getOrDefault(companyId);
        final Integer runDay = (runForPaymentDay != null) ? runForPaymentDay : 0;

        final boolean doLate = Boolean.TRUE.equals(applyLateDeductions);
        final boolean doAbsent = Boolean.TRUE.equals(applyAbsentDeductions);
        final boolean doOof = Boolean.TRUE.equals(applyOofDeductions);

        List<Employee> employees = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive() && e.getCompany() != null && e.getCompany().getId().equals(companyId))
                .toList();

        List<PayrollPreviewDto> result = new ArrayList<>();
        LocalDate[] period = getPayrollPeriod(year, month, settings);

        for (Employee e : employees) {
            EmployeeSalaryStructure struct = structureRepo.findByEmployeeId(e.getId()).orElse(null);
            if (struct == null) continue;

            List<AllowanceDetailDto> allowanceDetails = new ArrayList<>();
            List<DeductionDetailDto> deductionDetails = new ArrayList<>();

            BigDecimal basic = BigDecimal.ZERO, allowancesTotal = BigDecimal.ZERO, gross = BigDecimal.ZERO;
            BigDecimal totalDeductions = BigDecimal.ZERO, netPay = BigDecimal.ZERO, customDeductions = BigDecimal.ZERO;
            BigDecimal overtimeAmount = BigDecimal.ZERO, bonus = BigDecimal.ZERO;

            EmployeeFuelSetting fuelSetting = fuelSettingRepo.findByEmployeeId(e.getId()).orElse(null);

            if (runDay == 0) {
                basic = nvl(struct.getBasicSalary());
                BigDecimal hra = nvl(struct.getHra()), transport = nvl(struct.getTransportAllowance()), otherAllowances = nvl(struct.getOtherAllowances());

                if (hra.compareTo(BigDecimal.ZERO) > 0) allowanceDetails.add(new AllowanceDetailDto("House Rent (HRA)", hra, 0));
                if (transport.compareTo(BigDecimal.ZERO) > 0) allowanceDetails.add(new AllowanceDetailDto("Transport Allowance", transport, 0));
                if (otherAllowances.compareTo(BigDecimal.ZERO) > 0) allowanceDetails.add(new AllowanceDetailDto("Other Allowances", otherAllowances, 0));

                List<EmployeeAllowance> customAllowances = allowanceRepo.findByEmployeeIdAndDeletedFalse(e.getId()).stream()
                        .filter(EmployeeAllowance::isActive).filter(a -> !a.isOnHold()).toList();

                BigDecimal fuelAllowance = BigDecimal.ZERO;
                List<EmployeeAllowance> fuelCustom = customAllowances.stream()
                        .filter(a -> a.getAllowanceName() != null && a.getAllowanceName().toLowerCase().contains("fuel"))
                        .filter(a -> a.getPaymentDay() == null || a.getPaymentDay() == 0).toList();
                fuelAllowance = fuelAllowance.add(fuelCustom.stream().map(a -> nvl(a.getAmount())).reduce(BigDecimal.ZERO, BigDecimal::add));

                if (fuelSetting != null && !"NONE".equals(fuelSetting.getAllowanceType()) && (fuelSetting.getPaymentDay() == null || fuelSetting.getPaymentDay() == 0)) {
                    BigDecimal fleetFuel = fuelAllowanceService.calculateAllowanceForPeriod(e.getId(), period[0], period[1]);
                    if (fleetFuel != null) fuelAllowance = fuelAllowance.add(fleetFuel);
                }

                if (fuelAllowance.compareTo(BigDecimal.ZERO) > 0) allowanceDetails.add(new AllowanceDetailDto("Fuel Allowance", fuelAllowance, 0));

                for (EmployeeAllowance a : customAllowances) {
                    if (a.getAllowanceName() != null && !a.getAllowanceName().toLowerCase().contains("fuel") && (a.getPaymentDay() == null || a.getPaymentDay() == 0)) {
                        allowanceDetails.add(new AllowanceDetailDto(a.getAllowanceName(), nvl(a.getAmount()), 0));
                    }
                }

                allowancesTotal = allowanceDetails.stream().map(AllowanceDetailDto::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
                gross = basic.add(allowancesTotal);

                if (struct.isOtEligible()) {
                    List<OvertimeEntry> otList = new ArrayList<>();
                    int prevMonth = month == 1 ? 12 : month - 1;
                    int prevYear = month == 1 ? year - 1 : year;

                    otList.addAll(otRepo.findAllByEmployeeIdAndPeriodYearAndPeriodMonthAndStatus(e.getId(), prevYear, prevMonth, "APPROVED"));
                    otList.addAll(otRepo.findAllByEmployeeIdAndPeriodYearAndPeriodMonthAndStatus(e.getId(), year, month, "APPROVED"));

                    BigDecimal totalOtHours = otList.stream()
                            .filter(ot -> {
                                LocalDate otDate = ot.getOtDate();
                                return otDate != null && !otDate.isBefore(period[0]) && !otDate.isAfter(period[1]);
                            })
                            .map(OvertimeEntry::getHours)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);

                    if (totalOtHours.compareTo(BigDecimal.ZERO) > 0) {
                        BigDecimal otDivisor = new BigDecimal("240");
                        if (e.getShift() != null) {
                            BigDecimal calcDivisor = e.getShift().calculateMonthlyOtDivisor();
                            if (calcDivisor != null && calcDivisor.compareTo(BigDecimal.ZERO) > 0) otDivisor = calcDivisor;
                        } else if (settings.getOtDivisor() != null && settings.getOtDivisor().compareTo(BigDecimal.ZERO) > 0) otDivisor = settings.getOtDivisor();
                        overtimeAmount = basic.divide(otDivisor, 4, RoundingMode.HALF_UP).multiply(totalOtHours).multiply(nvl(settings.getOtMultiplier())).setScale(2, RoundingMode.HALF_UP);
                        gross = gross.add(overtimeAmount);
                    }
                }

                BigDecimal epfEmployee = basic.multiply(nvl(settings.getEpfEmployeeRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                if (epfEmployee.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("EPF Employee (" + settings.getEpfEmployeeRate() + "%)", epfEmployee));

                BigDecimal welfareDed = BigDecimal.ZERO;
                boolean tierMatched = false;
                if (settings.getWelfareTiers() != null && !settings.getWelfareTiers().isEmpty()) {
                    for (WelfareTier tier : settings.getWelfareTiers()) {
                        if (basic.compareTo(nvl(tier.getMinSalary())) >= 0 && (tier.getMaxSalary() == null || basic.compareTo(tier.getMaxSalary()) <= 0)) {
                            welfareDed = basic.multiply(nvl(tier.getEmployeeRate())).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP); tierMatched = true; break;
                        }
                    }
                }
                if (!tierMatched) welfareDed = nvl(settings.getWelfareDeduction());
                if (welfareDed.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("Welfare", welfareDed));

                BigDecimal loanDeductions = loanRepo.findByEmployeeIdAndStatus(e.getId(), "ACTIVE").stream()
                        .map(loan -> {
                            BigDecimal installment = nvl(loan.getMonthlyInstallment());
                            BigDecimal remaining = nvl(loan.getRemainingAmount());
                            return remaining.compareTo(installment) < 0 ? remaining : installment;
                        }).reduce(BigDecimal.ZERO, BigDecimal::add);
                if (loanDeductions.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("Loan Installment", loanDeductions));

                List<CustomDeduction> pendingDeductions = deductionRepo.findByEmployeeIdAndTargetMonthAndTargetYearAndStatus(e.getId(), month, year, "PENDING");
                customDeductions = pendingDeductions.stream().map(d -> nvl(d.getAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
                if (customDeductions.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("Custom Deductions", customDeductions));

                BigDecimal lateDeduction = BigDecimal.ZERO, absentDeduction = BigDecimal.ZERO, oofDeduction = BigDecimal.ZERO;
                if (doLate || doAbsent || doOof) {
                    AttendanceDeductions calc = calculateAttendanceDeductions(e, period[0], period[1], companyId, doLate, doAbsent, doOof, settings, basic);
                    lateDeduction = calc.lateDeduction(); absentDeduction = calc.absentDeduction(); oofDeduction = calc.oofDeduction();
                    if (lateDeduction.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("Late Deduction", lateDeduction));
                    if (absentDeduction.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("Absent Deduction", absentDeduction));
                    if (oofDeduction.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("Out of Fence Deduction", oofDeduction));
                }

                BigDecimal payeTax = calculatePayeTax(gross.subtract(epfEmployee));
                if (payeTax.compareTo(BigDecimal.ZERO) > 0) deductionDetails.add(new DeductionDetailDto("PAYE Tax", payeTax));

                totalDeductions = deductionDetails.stream().map(DeductionDetailDto::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
                netPay = gross.subtract(totalDeductions);

            } else {
                BigDecimal runDayTotal = BigDecimal.ZERO;

                List<EmployeeAllowance> customAllowances = allowanceRepo.findByEmployeeIdAndDeletedFalse(e.getId())
                        .stream().filter(EmployeeAllowance::isActive).filter(a -> !a.isOnHold()).toList();

                List<EmployeeAllowance> runDayAllowances = customAllowances.stream()
                        .filter(a -> a.getPaymentDay() != null && a.getPaymentDay().equals(runDay)).toList();
                for (EmployeeAllowance a : runDayAllowances) {
                    allowanceDetails.add(new AllowanceDetailDto(a.getAllowanceName(), nvl(a.getAmount()), runDay));
                    runDayTotal = runDayTotal.add(nvl(a.getAmount()));
                }

                if (fuelSetting != null && !"NONE".equals(fuelSetting.getAllowanceType()) && fuelSetting.getPaymentDay() != null && fuelSetting.getPaymentDay().equals(runDay)) {
                    BigDecimal fleetFuel = fuelAllowanceService.calculateAllowanceForPeriod(e.getId(), period[0], period[1]);
                    if (fleetFuel != null && fleetFuel.compareTo(BigDecimal.ZERO) > 0) {
                        allowanceDetails.add(new AllowanceDetailDto("Fuel Allowance", fleetFuel, runDay));
                        runDayTotal = runDayTotal.add(fleetFuel);
                    }
                }

                if (runDayTotal.compareTo(BigDecimal.ZERO) == 0) continue;

                basic = BigDecimal.ZERO;
                gross = runDayTotal;
                netPay = gross;
                allowancesTotal = runDayTotal;
                totalDeductions = BigDecimal.ZERO;
            }

            result.add(new PayrollPreviewDto(
                    e.getId(), e.getEmpNo(), e.getFirstName() + " " + e.getLastName(),
                    basic, allowancesTotal, overtimeAmount, bonus, customDeductions,
                    gross, totalDeductions, netPay, struct.isSalaryOnHold(),
                    allowanceDetails, deductionDetails
            ));
        }

        return result;
    }

    // 🆕 HELPER METHOD: Payroll Period (Start Date & End Date) හදන තැන
    private LocalDate[] getPayrollPeriod(int periodYear, int periodMonth, CompanyPayrollSettings settings) {
        YearMonth ym = YearMonth.of(periodYear, periodMonth);
        int cutoff = settings.getAttendanceCutoffDay() != null ? settings.getAttendanceCutoffDay() : 0;

        LocalDate endDate;
        LocalDate startDate;

        if (cutoff <= 0 || cutoff >= ym.lengthOfMonth()) {
            startDate = ym.atDay(1);
            endDate = ym.atEndOfMonth();
        } else {
            endDate = ym.atDay(cutoff);
            startDate = endDate.minusMonths(1).plusDays(1);
        }
        return new LocalDate[]{startDate, endDate};
    }

    private AttendanceDeductions calculateAttendanceDeductions(Employee emp, LocalDate startDate, LocalDate endDate, Long companyId,
                                                               boolean doLate, boolean doAbsent, boolean doOof, CompanyPayrollSettings settings, BigDecimal basic) {

        List<Attendance> attendances = attendanceRepo.findByEmployeeIdAndPunchTimeBetween(emp.getId(), startDate.atStartOfDay(), endDate.atTime(LocalTime.MAX));

        int oofDays = 0;
        Map<LocalDate, LocalTime> earliestInPerDay = new HashMap<>();

        for (Attendance att : attendances) {
            if (att.getStatus() == null) continue;
            if ("OUT_OF_FENCE".equals(att.getStatus())) oofDays++;
            if ("IN".equals(att.getPunchType()) && att.getPunchTime() != null) {
                LocalDate d = att.getPunchTime().toLocalDate();
                LocalTime t = att.getPunchTime().toLocalTime();
                LocalTime existing = earliestInPerDay.get(d);
                if (existing == null || t.isBefore(existing)) earliestInPerDay.put(d, t);
            }
        }

        int lateDays = 0;
        if (emp.getShift() != null && emp.getShift().getStartTime() != null) {
            LocalTime threshold = emp.getShift().getStartTime().plusMinutes(emp.getShift().getGraceMinutes());
            for (LocalTime t : earliestInPerDay.values()) {
                if (t.isAfter(threshold)) lateDays++;
            }
        }

        BigDecimal absentDays = BigDecimal.ZERO;
        LocalDate today = LocalDate.now();

        CompanyLeaveSettings leaveSettings = companyLeaveSettingsRepo.findByCompanyId(companyId).orElse(null);

        Set<LocalDate> approvedLeaveDates = new HashSet<>();
        List<LeaveRequest> leaves = leaveRequestRepo.findApprovedLeavesInPeriod(emp.getId(), "APPROVED", startDate, endDate);
        for (LeaveRequest lr : leaves) {
            if (lr.getStartDate() == null || lr.getEndDate() == null) continue;
            LocalDate ls = lr.getStartDate().isBefore(startDate) ? startDate : lr.getStartDate();
            LocalDate le = lr.getEndDate().isAfter(endDate) ? endDate : lr.getEndDate();
            for (LocalDate d = ls; !d.isAfter(le); d = d.plusDays(1)) approvedLeaveDates.add(d);
        }

        Set<LocalDate> holidays = new HashSet<>();
        List<Holiday> holidayList = holidayRepo.findByHolidayDateBetween(startDate, endDate);
        for (Holiday h : holidayList) {
            if (h.getHolidayDate() != null) holidays.add(h.getHolidayDate());
        }

        for (LocalDate d = startDate; !d.isAfter(endDate); d = d.plusDays(1)) {
            if (d.isAfter(today)) continue;
            if (holidays.contains(d)) continue;
            if (approvedLeaveDates.contains(d)) continue;

            double fraction = workingDayFraction(d, leaveSettings);
            if (fraction <= 0) continue;
            if (earliestInPerDay.containsKey(d)) continue;

            absentDays = absentDays.add(BigDecimal.valueOf(fraction));
        }

        BigDecimal lateDeduction = BigDecimal.ZERO, absentDeduction = BigDecimal.ZERO, oofDeduction = BigDecimal.ZERO;

        if (doLate) {
            int freeDays = settings.getLateFreeDaysPerMonth() != null ? settings.getLateFreeDaysPerMonth() : 0;
            int chargeableLateDays = Math.max(0, lateDays - freeDays);
            if ("FIXED".equals(settings.getLateDeductionType())) {
                lateDeduction = nvl(settings.getLateFixedAmount()).multiply(new BigDecimal(chargeableLateDays)).setScale(2, RoundingMode.HALF_UP);
            } else {
                BigDecimal divisor = nvl(settings.getAbsentDivisor());
                if (divisor.compareTo(BigDecimal.ZERO) <= 0) divisor = new BigDecimal("30");
                BigDecimal monthlyHours = divisor.multiply(new BigDecimal("8"));
                BigDecimal hourlyRate = basic.divide(monthlyHours, 4, RoundingMode.HALF_UP);
                lateDeduction = hourlyRate.multiply(new BigDecimal(chargeableLateDays)).setScale(2, RoundingMode.HALF_UP);
            }
        }

        if (doAbsent) {
            BigDecimal divisor = nvl(settings.getAbsentDivisor());
            if (divisor.compareTo(BigDecimal.ZERO) <= 0) divisor = new BigDecimal("30");
            BigDecimal dailyRate = basic.divide(divisor, 4, RoundingMode.HALF_UP);
            absentDeduction = dailyRate.multiply(absentDays).setScale(2, RoundingMode.HALF_UP);
        }

        if (doOof) {
            BigDecimal divisor = nvl(settings.getAbsentDivisor());
            if (divisor.compareTo(BigDecimal.ZERO) <= 0) divisor = new BigDecimal("30");
            BigDecimal dailyRate = basic.divide(divisor, 4, RoundingMode.HALF_UP);
            oofDeduction = dailyRate.multiply(new BigDecimal(oofDays)).setScale(2, RoundingMode.HALF_UP);
        }

        return new AttendanceDeductions(lateDays, absentDays, oofDays, lateDeduction, absentDeduction, oofDeduction);
    }

    private double workingDayFraction(LocalDate date, CompanyLeaveSettings s) {
        DayOfWeek dow = date.getDayOfWeek();
        if (dow == DayOfWeek.SUNDAY) return (s != null && s.isSundayWorking()) ? 1.0 : 0.0;
        if (dow == DayOfWeek.SATURDAY) {
            if (s == null) return 0.0;
            int satIdx = (date.getDayOfMonth() - 1) / 7 + 1;
            boolean firstTwo = satIdx <= 2;
            if (s.isSaturdayFirstTwoOff() && s.isSaturdayLastHalfDay()) return firstTwo ? 0.0 : 0.5;
            if (s.isSaturdayFirstTwoOff() && !s.isSaturdayLastHalfDay()) return firstTwo ? 0.0 : 1.0;
            if (!s.isSaturdayFirstTwoOff() && s.isSaturdayHalfDay()) return 0.5;
            return 1.0;
        }
        return 1.0;
    }

    private record AttendanceDeductions(int lateDays, BigDecimal absentDays, int oofDays, BigDecimal lateDeduction, BigDecimal absentDeduction, BigDecimal oofDeduction) {}

    @Transactional
    public PayrollRunResponse approve(Long runId) {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Payroll run not found"));
        if (!"DRAFT".equals(run.getStatus())) throw new RuntimeException("Only DRAFT payrolls can be approved");
        run.setStatus("APPROVED"); run.setApprovedBy(SecurityUtils.getCurrentUser().getUsername()); run.setApprovedAt(LocalDateTime.now());
        return toResponse(runRepo.save(run));
    }

    @Transactional
    public PayrollRunResponse markPaid(Long runId) {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Payroll run not found"));
        if (!"APPROVED".equals(run.getStatus())) throw new RuntimeException("Only APPROVED payrolls can be marked as paid");
        run.setStatus("PAID"); runRepo.save(run);

        List<Payslip> slips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId);
        LocalDateTime now = LocalDateTime.now();

        for (Payslip ps : slips) {
            ps.setPaid(true); ps.setPaidAt(now); ps.setPaymentMethod("BANK_TRANSFER");
            if (ps.getEmployee() != null && ps.getEmployee().getEmail() != null) {
                emailService.sendEmail(ps.getEmployee().getEmail(), "Your Payslip is Ready", "Dear " + ps.getEmployeeName() + ",\n\nYour payslip is now available.");
            }
        }
        payslipRepo.saveAll(slips);
        return toResponse(run);
    }

    @Transactional
    public void delete(Long runId) {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Payroll run not found"));
        if (!"DRAFT".equals(run.getStatus())) throw new RuntimeException("Only DRAFT payrolls can be deleted");
        payslipRepo.deleteAll(payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId));
        run.setDeleted(true); runRepo.save(run);
    }

    @Transactional(readOnly = true)
    public byte[] generateOtExcel(Long runId) throws IOException {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Payroll run not found"));
        List<Payslip> slips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("OT Report");
            CellStyle headerStyle = workbook.createCellStyle(); Font headerFont = workbook.createFont(); headerFont.setBold(true); headerStyle.setFont(headerFont);

            Row titleRow = sheet.createRow(0);
            titleRow.createCell(0).setCellValue("Overtime Report - " + run.getCompany().getName() + " (" + run.getPeriodYear() + "-" + run.getPeriodMonth() + ")");

            Row headerRow = sheet.createRow(2);
            String[] columns = {"Emp No", "Employee Name", "Basic Salary", "OT Hours", "Hourly Rate", "OT Amount"};
            for (int i = 0; i < columns.length; i++) { Cell cell = headerRow.createCell(i); cell.setCellValue(columns[i]); cell.setCellStyle(headerStyle); }

            int rowNum = 3; BigDecimal totalOtAmount = BigDecimal.ZERO;

            for (Payslip ps : slips) {
                if (ps.getOvertimePay() != null && ps.getOvertimePay().compareTo(BigDecimal.ZERO) > 0) {
                    Row row = sheet.createRow(rowNum++);
                    row.createCell(0).setCellValue(ps.getEmpNo()); row.createCell(1).setCellValue(ps.getEmployeeName());
                    row.createCell(2).setCellValue(nvl(ps.getBasicSalary()).doubleValue());

                    List<OvertimeEntry> otEntries = otRepo.findAllByEmployeeIdAndPeriodYearAndPeriodMonthAndStatus(ps.getEmployee().getId(), run.getPeriodYear(), run.getPeriodMonth(), "APPROVED");
                    BigDecimal otHours = otEntries.stream().map(OvertimeEntry::getHours).reduce(BigDecimal.ZERO, BigDecimal::add);

                    double hourlyRate = 0;
                    if (otHours.doubleValue() > 0) hourlyRate = ps.getOvertimePay().divide(otHours, 2, RoundingMode.HALF_UP).doubleValue();

                    row.createCell(3).setCellValue(otHours.doubleValue()); row.createCell(4).setCellValue(hourlyRate); row.createCell(5).setCellValue(ps.getOvertimePay().doubleValue());
                    totalOtAmount = totalOtAmount.add(ps.getOvertimePay());
                }
            }

            Row totalRow = sheet.createRow(rowNum + 1);
            totalRow.createCell(4).setCellValue("Total OT:"); totalRow.createCell(5).setCellValue(totalOtAmount.doubleValue()); totalRow.getCell(5).setCellStyle(headerStyle);
            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out); return out.toByteArray();
        }
    }

    @Transactional(readOnly = true)
    public byte[] generateLateExcel(Long runId) throws IOException {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Payroll run not found"));
        List<Payslip> slips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Late Deductions");
            CellStyle headerStyle = workbook.createCellStyle(); Font headerFont = workbook.createFont(); headerFont.setBold(true); headerStyle.setFont(headerFont);

            Row headerRow = sheet.createRow(0);
            String[] columns = {"Emp No", "Employee Name", "Basic Salary", "Late Deduction (LKR)"};
            for (int i = 0; i < columns.length; i++) { Cell cell = headerRow.createCell(i); cell.setCellValue(columns[i]); cell.setCellStyle(headerStyle); }

            int rowNum = 1;
            for (Payslip ps : slips) {
                if (ps.getLateDeduction() != null && ps.getLateDeduction().compareTo(BigDecimal.ZERO) > 0) {
                    Row row = sheet.createRow(rowNum++);
                    row.createCell(0).setCellValue(ps.getEmpNo()); row.createCell(1).setCellValue(ps.getEmployeeName());
                    row.createCell(2).setCellValue(nvl(ps.getBasicSalary()).doubleValue()); row.createCell(3).setCellValue(ps.getLateDeduction().doubleValue());
                }
            }
            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out); return out.toByteArray();
        }
    }

    @Transactional(readOnly = true)
    public byte[] generateAbsentExcel(Long runId) throws IOException {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Payroll run not found"));
        List<Payslip> slips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Absent Deductions");
            CellStyle headerStyle = workbook.createCellStyle(); Font headerFont = workbook.createFont(); headerFont.setBold(true); headerStyle.setFont(headerFont);

            Row headerRow = sheet.createRow(0);
            String[] columns = {"Emp No", "Employee Name", "Basic Salary", "Absent Deduction (LKR)"};
            for (int i = 0; i < columns.length; i++) { Cell cell = headerRow.createCell(i); cell.setCellValue(columns[i]); cell.setCellStyle(headerStyle); }

            int rowNum = 1;
            for (Payslip ps : slips) {
                if (ps.getAbsentDeduction() != null && ps.getAbsentDeduction().compareTo(BigDecimal.ZERO) > 0) {
                    Row row = sheet.createRow(rowNum++);
                    row.createCell(0).setCellValue(ps.getEmpNo()); row.createCell(1).setCellValue(ps.getEmployeeName());
                    row.createCell(2).setCellValue(nvl(ps.getBasicSalary()).doubleValue()); row.createCell(3).setCellValue(ps.getAbsentDeduction().doubleValue());
                }
            }
            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out); return out.toByteArray();
        }
    }

    @Transactional(readOnly = true)
    public byte[] generateOofExcel(Long runId) throws IOException {
        PayrollRun run = runRepo.findById(runId).orElseThrow(() -> new RuntimeException("Payroll run not found"));
        List<Payslip> slips = payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("OOF Deductions");
            CellStyle headerStyle = workbook.createCellStyle(); Font headerFont = workbook.createFont(); headerFont.setBold(true); headerStyle.setFont(headerFont);

            Row headerRow = sheet.createRow(0);
            String[] columns = {"Emp No", "Employee Name", "Basic Salary", "OOF Deduction (LKR)"};
            for (int i = 0; i < columns.length; i++) { Cell cell = headerRow.createCell(i); cell.setCellValue(columns[i]); cell.setCellStyle(headerStyle); }

            int rowNum = 1;
            for (Payslip ps : slips) {
                if (ps.getOofDeduction() != null && ps.getOofDeduction().compareTo(BigDecimal.ZERO) > 0) {
                    Row row = sheet.createRow(rowNum++);
                    row.createCell(0).setCellValue(ps.getEmpNo()); row.createCell(1).setCellValue(ps.getEmployeeName());
                    row.createCell(2).setCellValue(nvl(ps.getBasicSalary()).doubleValue()); row.createCell(3).setCellValue(ps.getOofDeduction().doubleValue());
                }
            }
            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out); return out.toByteArray();
        }
    }

    private BigDecimal calculatePayeTax(BigDecimal monthlyTaxable) {
        if (monthlyTaxable == null) return BigDecimal.ZERO;
        if (monthlyTaxable.compareTo(new BigDecimal("100000")) <= 0) return BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        BigDecimal remaining = monthlyTaxable.subtract(new BigDecimal("100000"));
        BigDecimal tier1 = remaining.min(new BigDecimal("41667")); tax = tax.add(tier1.multiply(new BigDecimal("0.06"))); remaining = remaining.subtract(tier1);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) return tax.setScale(2, RoundingMode.HALF_UP);
        BigDecimal tier2 = remaining.min(new BigDecimal("41667")); tax = tax.add(tier2.multiply(new BigDecimal("0.12"))); remaining = remaining.subtract(tier2);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) return tax.setScale(2, RoundingMode.HALF_UP);
        BigDecimal tier3 = remaining.min(new BigDecimal("41667")); tax = tax.add(tier3.multiply(new BigDecimal("0.18"))); remaining = remaining.subtract(tier3);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) return tax.setScale(2, RoundingMode.HALF_UP);
        BigDecimal tier4 = remaining.min(new BigDecimal("41667")); tax = tax.add(tier4.multiply(new BigDecimal("0.24"))); remaining = remaining.subtract(tier4);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) return tax.setScale(2, RoundingMode.HALF_UP);
        BigDecimal tier5 = remaining.min(new BigDecimal("41667")); tax = tax.add(tier5.multiply(new BigDecimal("0.30"))); remaining = remaining.subtract(tier5);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) return tax.setScale(2, RoundingMode.HALF_UP);
        tax = tax.add(remaining.multiply(new BigDecimal("0.36")));
        return tax.setScale(2, RoundingMode.HALF_UP);
    }

    private PayrollRunResponse toResponse(PayrollRun r) {
        return new PayrollRunResponse(r.getId(), r.getCompany().getId(), r.getCompany().getName(),
                r.getPeriodYear(), r.getPeriodMonth(), r.getStatus(), r.getTotalGross(), r.getTotalDeductions(),
                r.getTotalNet(), r.getTotalEmployees(), r.getGeneratedBy(), r.getGeneratedAt(),
                r.getApprovedBy(), r.getApprovedAt(), r.getNotes(),
                r.getRunForPaymentDay());
    }

    private BigDecimal nvl(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
}