package com.acme.hrm.leave.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.leave.domain.CompanyLeaveSettings;
import com.acme.hrm.leave.domain.LeaveBalance;
import com.acme.hrm.leave.repository.LeaveBalanceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class LeaveBalanceService {

    private final LeaveBalanceRepository leaveBalanceRepository;
    private final LeaveSettingsService leaveSettingsService;

    @Transactional
    public void ensureBalancesGenerated(Employee employee, int year) {
        if (employee.getDateOfJoining() == null) return;

        CompanyLeaveSettings settings = leaveSettingsService.getOrDefault(employee.getCompany().getId());

        int dojYear = employee.getDateOfJoining().getYear();
        int dojMonth = employee.getDateOfJoining().getMonthValue();

        double annualDays = 0.0;
        double casualDays = 0.0;
        double sickDays = 0.0;

        if (year == dojYear) {
            LocalDate endEvaluationDate;

            if (year == LocalDate.now().getYear()) {
                endEvaluationDate = LocalDate.now();
            } else {
                endEvaluationDate = LocalDate.of(year, 12, 31);
            }

            if (!endEvaluationDate.isBefore(employee.getDateOfJoining())) {
                long monthsPassed = ChronoUnit.MONTHS.between(
                        employee.getDateOfJoining(), endEvaluationDate
                );
                annualDays = Math.min(6.0, monthsPassed * 0.5);
            }

            casualDays = 0.0;
            sickDays = 0.0;

        } else if (year == dojYear + 1) {

            if (dojMonth >= 1 && dojMonth <= 3) {
                annualDays = 14.0;
            } else if (dojMonth >= 4 && dojMonth <= 6) {
                annualDays = 10.0;
            } else if (dojMonth >= 7 && dojMonth <= 9) {
                annualDays = 7.0;
            } else {
                annualDays = 4.0;
            }

            casualDays = (double) settings.getCasualLeaves();
            sickDays = (double) settings.getSickLeaves();

        } else if (year >= dojYear + 2) {

            annualDays = 14.0;
            casualDays = (double) settings.getCasualLeaves();
            sickDays = (double) settings.getSickLeaves();
        }

        saveOrUpdateBalance(employee, "ANNUAL", annualDays, year);
        saveOrUpdateBalance(employee, "CASUAL", casualDays, year);
        saveOrUpdateBalance(employee, "SICK", sickDays, year);
    }

    private void saveOrUpdateBalance(Employee employee, String type, double totalDays, int year) {
        Optional<LeaveBalance> existing = leaveBalanceRepository
                .findByEmployeeIdAndLeaveTypeAndYear(employee.getId(), type, year);

        if (existing.isPresent()) {
            LeaveBalance balance = existing.get();
            balance.setTotalDays(totalDays);
            leaveBalanceRepository.save(balance);
        } else {
            leaveBalanceRepository.save(LeaveBalance.builder()
                    .employee(employee)
                    .leaveType(type)
                    .totalDays(totalDays)
                    .usedDays(0.0)
                    .year(year)
                    .build());
        }
    }
}