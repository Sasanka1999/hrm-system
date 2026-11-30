package com.acme.hrm.payroll.service;

import com.acme.hrm.attendance.domain.Attendance;
import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeBankDetail;
import com.acme.hrm.employee.domain.SalaryType;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.payroll.domain.DailyWageSetting;
import com.acme.hrm.payroll.domain.WeeklyPayrollRun;
import com.acme.hrm.payroll.domain.WeeklyPayslip;
import com.acme.hrm.payroll.dto.DailyWagePreviewDto;
import com.acme.hrm.payroll.repository.DailyWageSettingRepository;
import com.acme.hrm.payroll.repository.OvertimeEntryRepository;
import com.acme.hrm.payroll.repository.WeeklyPayrollRunRepository;
import com.acme.hrm.payroll.repository.WeeklyPayslipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DailyWagePayrollService {

    private final EmployeeRepository employeeRepository;
    private final AttendanceRepository attendanceRepository;
    private final CompanyRepository companyRepository;
    private final WeeklyPayrollRunRepository weeklyRunRepository;
    private final WeeklyPayslipRepository weeklyPayslipRepository;
    private final DailyWageSettingRepository dailyWageSettingRepository;
    private final OvertimeEntryRepository overtimeEntryRepository;

    @Transactional(readOnly = true)
    public List<DailyWagePreviewDto> previewPayroll(Long companyId, LocalDate startDate, LocalDate endDate) {
        List<Employee> dailyEmployees = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive() && e.getCompany() != null && e.getCompany().getId().equals(companyId))
                .filter(e -> e.getSalaryType() == SalaryType.DAILY)
                .toList();

        // Settings ලබා ගැනීම (Break Time එක සහ OT Multiplier)
        DailyWageSetting settings = dailyWageSettingRepository.findByCompanyId(companyId).orElse(new DailyWageSetting());
        BigDecimal otMultiplier = settings.getOtMultiplier() != null ? settings.getOtMultiplier() : new BigDecimal("1.50");
        int defaultBreakMins = settings.getDefaultBreakMinutes() != null ? settings.getDefaultBreakMinutes() : 60;

        List<DailyWagePreviewDto> previewList = new ArrayList<>();

        for (Employee emp : dailyEmployees) {
            BigDecimal dailyRate = emp.getDailyRate() != null ? emp.getDailyRate() : BigDecimal.ZERO;
            if (dailyRate.compareTo(BigDecimal.ZERO) == 0) continue;

            BigDecimal shiftHours = new BigDecimal("8.00");
            if (emp.getShift() != null && emp.getShift().getDailyWorkHours().compareTo(BigDecimal.ZERO) > 0) {
                shiftHours = emp.getShift().getDailyWorkHours();
            }

            // අලුත් break time එක පාවිච්චි කරලා Attendance එක ගණනය කරනවා
            AttendanceSummary summary = calculateAttendance(emp, startDate, endDate, defaultBreakMins, shiftHours);

            BigDecimal paidDays = summary.paidDays;
            int presentDays = summary.presentDays;

            BigDecimal basicEarning = paidDays.multiply(dailyRate).setScale(2, RoundingMode.HALF_UP);

            BigDecimal transportRate = emp.getDailyTransportAllowance() != null ? emp.getDailyTransportAllowance() : BigDecimal.ZERO;
            BigDecimal transportAllowance = new BigDecimal(presentDays).multiply(transportRate).setScale(2, RoundingMode.HALF_UP);

            BigDecimal approvedOtHours = overtimeEntryRepository.findTotalApprovedOtHours(emp.getId(), startDate, endDate);
            if (approvedOtHours == null) approvedOtHours = BigDecimal.ZERO;

            BigDecimal otRate = dailyRate.divide(shiftHours, 2, RoundingMode.HALF_UP).multiply(otMultiplier);
            BigDecimal otAmount = approvedOtHours.multiply(otRate).setScale(2, RoundingMode.HALF_UP);

            BigDecimal epfBase = basicEarning.add(otAmount);
            BigDecimal epfDeduction = epfBase.multiply(new BigDecimal("0.08")).setScale(2, RoundingMode.HALF_UP);

            BigDecimal netSalary = basicEarning.add(otAmount).add(transportAllowance).subtract(epfDeduction);

            String designation = emp.getDesignation() != null ? emp.getDesignation().getName() : "";
            String bankName = "", branchName = "", accNo = "";
            if (emp.getBankDetails() != null && !emp.getBankDetails().isEmpty()) {
                EmployeeBankDetail bank = emp.getBankDetails().get(0);
                bankName = bank.getBankName() != null ? bank.getBankName() : "";
                branchName = bank.getBranchName() != null ? bank.getBranchName() : "";
                accNo = bank.getAccountNumber() != null ? bank.getAccountNumber() : "";
            }

            previewList.add(new DailyWagePreviewDto(
                    emp.getId(), emp.getEmpNo(), emp.getFirstName() + " " + emp.getLastName(),
                    designation, bankName, branchName, accNo,
                    presentDays, paidDays,
                    summary.totalHours, shiftHours, dailyRate, basicEarning,
                    approvedOtHours, otAmount, transportAllowance, epfDeduction, netSalary
            ));
        }
        return previewList;
    }

    private static class AttendanceSummary {
        BigDecimal totalHours = BigDecimal.ZERO;
        BigDecimal paidDays = BigDecimal.ZERO;
        int presentDays = 0;
    }

    private AttendanceSummary calculateAttendance(Employee emp, LocalDate startDate, LocalDate endDate, long breakMins, BigDecimal shiftHours) {
        AttendanceSummary summary = new AttendanceSummary();
        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(LocalTime.MAX);
        List<Attendance> punches = attendanceRepository.findByEmployeeIdAndPunchTimeBetween(emp.getId(), start, end);
        if (punches == null || punches.isEmpty()) return summary;

        Map<LocalDate, List<Attendance>> punchesByDate = punches.stream()
                .collect(Collectors.groupingBy(p -> p.getPunchTime().toLocalDate()));

        for (Map.Entry<LocalDate, List<Attendance>> entry : punchesByDate.entrySet()) {
            List<Attendance> dayPunches = entry.getValue();
            dayPunches.sort(Comparator.comparing(Attendance::getPunchTime));

            LocalDateTime firstIn = null;
            LocalDateTime lastOut = null;
            for (Attendance p : dayPunches) {
                if ("IN".equalsIgnoreCase(p.getPunchType())) { if (firstIn == null) firstIn = p.getPunchTime(); }
                else if ("OUT".equalsIgnoreCase(p.getPunchType())) { lastOut = p.getPunchTime(); }
            }

            if (firstIn != null && lastOut != null && lastOut.isAfter(firstIn)) {
                long totalMins = Duration.between(firstIn, lastOut).toMinutes();
                // Settings වලින් ආපු Break Time එක අඩු කරනවා
                long workedMins = totalMins - breakMins;

                if (workedMins > 0) {
                    BigDecimal workedHours = BigDecimal.valueOf(workedMins).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
                    summary.totalHours = summary.totalHours.add(workedHours);
                    summary.presentDays++;

                    BigDecimal dayFraction = BigDecimal.ZERO;
                    BigDecimal halfDay = shiftHours.multiply(new BigDecimal("0.5"));
                    BigDecimal threeQuarterDay = shiftHours.multiply(new BigDecimal("0.75"));

                    if (workedHours.compareTo(shiftHours) >= 0) {
                        dayFraction = BigDecimal.ONE;
                    } else if (workedHours.compareTo(threeQuarterDay) >= 0) {
                        dayFraction = new BigDecimal("0.75");
                    } else if (workedHours.compareTo(halfDay) >= 0) {
                        dayFraction = new BigDecimal("0.50");
                    }

                    summary.paidDays = summary.paidDays.add(dayFraction);
                }
            }
        }
        return summary;
    }

    @Transactional
    public WeeklyPayrollRun savePayroll(Long companyId, LocalDate startDate, LocalDate endDate, List<DailyWagePreviewDto> payrollData) {
        if (weeklyRunRepository.existsByCompanyIdAndStartDateAndEndDate(companyId, startDate, endDate)) {
            throw new RuntimeException("Payroll already generated for this week.");
        }

        Company company = companyRepository.findById(companyId).orElseThrow(() -> new RuntimeException("Company not found"));
        WeeklyPayrollRun run = WeeklyPayrollRun.builder()
                .company(company).startDate(startDate).endDate(endDate)
                .status("PROCESSED").totalGrossAmount(BigDecimal.ZERO).totalNetAmount(BigDecimal.ZERO)
                .build();
        run = weeklyRunRepository.save(run);

        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalNet = BigDecimal.ZERO;
        List<WeeklyPayslip> payslips = new ArrayList<>();

        for (DailyWagePreviewDto dto : payrollData) {
            Employee emp = employeeRepository.findById(dto.employeeId()).orElseThrow();
            WeeklyPayslip payslip = new WeeklyPayslip();
            payslip.setWeeklyRun(run);
            payslip.setEmployee(emp);

            payslip.setDaysWorked(dto.paidDays() != null ? dto.paidDays() : BigDecimal.ZERO);
            payslip.setDailyRate(dto.dailyRate() != null ? dto.dailyRate() : BigDecimal.ZERO);
            payslip.setBasicEarning(dto.basicEarning() != null ? dto.basicEarning() : BigDecimal.ZERO);
            payslip.setOtHours(dto.otHours() != null ? dto.otHours() : BigDecimal.ZERO);
            payslip.setOtAmount(dto.otAmount() != null ? dto.otAmount() : BigDecimal.ZERO);
            payslip.setTransportAllowance(dto.transportAllowance() != null ? dto.transportAllowance() : BigDecimal.ZERO);
            payslip.setEpfDeduction(dto.epfDeduction() != null ? dto.epfDeduction() : BigDecimal.ZERO);
            payslip.setNetSalary(dto.netSalary() != null ? dto.netSalary() : BigDecimal.ZERO);

            payslip.setPresentDays(dto.presentDays());

            payslips.add(payslip);
            totalGross = totalGross.add(payslip.getBasicEarning()).add(payslip.getOtAmount()).add(payslip.getTransportAllowance());
            totalNet = totalNet.add(payslip.getNetSalary());
        }

        weeklyPayslipRepository.saveAll(payslips);
        run.setTotalGrossAmount(totalGross);
        run.setTotalNetAmount(totalNet);
        return weeklyRunRepository.save(run);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPastRuns(Long companyId, Integer year, Integer month) {
        return weeklyRunRepository.findByCompanyIdOrderByStartDateDesc(companyId).stream()
                .filter(run -> year == null || run.getStartDate().getYear() == year)
                .filter(run -> month == null || run.getStartDate().getMonthValue() == month)
                .map(run -> {
                    Map<String, Object> map = new java.util.HashMap<>();
                    map.put("id", run.getId());
                    map.put("startDate", run.getStartDate().toString());
                    map.put("endDate", run.getEndDate().toString());
                    map.put("totalNetAmount", run.getTotalNetAmount());
                    map.put("status", run.getStatus());
                    return map;
                }).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<DailyWagePreviewDto> getRunPayslips(Long runId) {
        List<WeeklyPayslip> payslips = weeklyPayslipRepository.findByWeeklyRunIdWithDetails(runId);
        return payslips.stream().map(p -> {
            Employee emp = p.getEmployee();
            String bankName = "", branchName = "", accNo = "";
            if (emp.getBankDetails() != null && !emp.getBankDetails().isEmpty()) {
                bankName = emp.getBankDetails().get(0).getBankName();
                branchName = emp.getBankDetails().get(0).getBranchName();
                accNo = emp.getBankDetails().get(0).getAccountNumber();
            }

            return new DailyWagePreviewDto(
                    emp.getId(), emp.getEmpNo(), emp.getFirstName() + " " + emp.getLastName(),
                    emp.getDesignation() != null ? emp.getDesignation().getName() : "",
                    bankName, branchName, accNo,
                    p.getPresentDays() != null ? p.getPresentDays() : 0,
                    p.getDaysWorked(),
                    p.getDaysWorked().multiply(new BigDecimal("8")),
                    new BigDecimal("8.00"),
                    p.getDailyRate(), p.getBasicEarning(),
                    p.getOtHours(), p.getOtAmount(), p.getTransportAllowance(), p.getEpfDeduction(), p.getNetSalary()
            );
        }).toList();
    }
}