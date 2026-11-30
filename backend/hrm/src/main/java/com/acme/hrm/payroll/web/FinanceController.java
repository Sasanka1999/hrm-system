package com.acme.hrm.payroll.web;

import com.acme.hrm.payroll.domain.CustomDeduction;
import com.acme.hrm.payroll.domain.EmployeeLoan;
import com.acme.hrm.payroll.dto.CustomDeductionRequest;
import com.acme.hrm.payroll.dto.LoanRequest;
import com.acme.hrm.payroll.service.FinanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/finance")
@RequiredArgsConstructor
public class FinanceController {

    private final FinanceService financeService;

    // Loans
    @GetMapping("/loans/employee/{id}")
    public List<EmployeeLoan> getLoans(@PathVariable Long id) { return financeService.getLoans(id); }

    @PostMapping("/loans/employee/{id}")
    public EmployeeLoan createLoan(@PathVariable Long id, @RequestBody LoanRequest req) {
        return financeService.createLoan(id, req);
    }

    @DeleteMapping("/loans/{id}")
    public void cancelLoan(@PathVariable Long id) { financeService.cancelLoan(id); }

    // Custom Deductions
    @GetMapping("/deductions/employee/{id}")
    public List<CustomDeduction> getDeductions(@PathVariable Long id) { return financeService.getDeductions(id); }

    @PostMapping("/deductions/employee/{id}")
    public CustomDeduction createDeduction(@PathVariable Long id, @RequestBody CustomDeductionRequest req) {
        return financeService.createDeduction(id, req);
    }

    @DeleteMapping("/deductions/{id}")
    public void deleteDeduction(@PathVariable Long id) { financeService.deleteDeduction(id); }
}