package com.acme.hrm.payroll.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.payroll.domain.CustomDeduction;
import com.acme.hrm.payroll.domain.EmployeeLoan;
import com.acme.hrm.payroll.dto.CustomDeductionRequest;
import com.acme.hrm.payroll.dto.LoanRequest;
import com.acme.hrm.payroll.repository.CustomDeductionRepository;
import com.acme.hrm.payroll.repository.EmployeeLoanRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FinanceService {

    private final EmployeeLoanRepository loanRepo;
    private final CustomDeductionRepository deductionRepo;
    private final EmployeeRepository employeeRepository;

    // === LOANS ===
    @Transactional
    public EmployeeLoan createLoan(Long employeeId, LoanRequest req) {
        Employee emp = employeeRepository.findById(employeeId).orElseThrow();
        EmployeeLoan loan = EmployeeLoan.builder()
                .employee(emp)
                .loanType(req.loanType() != null ? req.loanType() : "LOAN")
                .totalAmount(req.totalAmount())
                .remainingAmount(req.totalAmount())
                .monthlyInstallment(req.monthlyInstallment())
                .startDate(req.startDate())
                .notes(req.notes())
                .status("ACTIVE")
                .build();
        return loanRepo.save(loan);
    }

    public List<EmployeeLoan> getLoans(Long employeeId) {
        return loanRepo.findByEmployeeIdOrderByStartDateDesc(employeeId);
    }

    @Transactional
    public void cancelLoan(Long loanId) {
        EmployeeLoan loan = loanRepo.findById(loanId).orElseThrow();
        loan.setStatus("CANCELLED");
        loanRepo.save(loan);
    }

    // === CUSTOM DEDUCTIONS ===
    @Transactional
    public CustomDeduction createDeduction(Long employeeId, CustomDeductionRequest req) {
        Employee emp = employeeRepository.findById(employeeId).orElseThrow();
        CustomDeduction ded = CustomDeduction.builder()
                .employee(emp)
                .reason(req.reason())
                .amount(req.amount())
                .targetMonth(req.targetMonth())
                .targetYear(req.targetYear())
                .status("PENDING")
                .build();
        return deductionRepo.save(ded);
    }

    public List<CustomDeduction> getDeductions(Long employeeId) {
        return deductionRepo.findByEmployeeIdOrderByCreatedAtDesc(employeeId);
    }

    @Transactional
    public void deleteDeduction(Long id) {
        CustomDeduction ded = deductionRepo.findById(id).orElseThrow();
        if ("APPLIED".equals(ded.getStatus())) {
            throw new RuntimeException("Cannot delete already applied deduction.");
        }
        ded.setDeleted(true);
        deductionRepo.save(ded);
    }
}