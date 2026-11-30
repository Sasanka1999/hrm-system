package com.acme.hrm.payroll.service;

import com.acme.hrm.payroll.domain.Payslip;
import com.acme.hrm.payroll.dto.PayslipResponse;
import com.acme.hrm.payroll.repository.PayslipRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PayslipService {

    private final PayslipRepository payslipRepo;

    @Transactional(readOnly = true)
    public List<PayslipResponse> getByPayrollRun(Long runId) {
        return payslipRepo.findByPayrollRunIdOrderByEmpNoAsc(runId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PayslipResponse getById(Long id) {
        Payslip p = payslipRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Payslip not found"));
        return toResponse(p);
    }

    @Transactional(readOnly = true)
    public List<PayslipResponse> getMyPayslips() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) {
            throw new RuntimeException("User is not linked to an employee.");
        }
        return payslipRepo
                .findByEmployeeIdOrderByPayrollRunPeriodYearDescPayrollRunPeriodMonthDesc(employeeId)
                .stream().map(this::toResponse).toList();
    }

    private PayslipResponse toResponse(Payslip p) {
        return new PayslipResponse(
                p.getId(),
                p.getPayrollRun().getId(),
                p.getPayrollRun().getPeriodYear(),
                p.getPayrollRun().getPeriodMonth(),
                p.getPayrollRun().getCompany().getName(),
                p.getEmployee().getId(),
                p.getEmpNo(),
                p.getEmployeeName(),
                p.getDesignation(),
                p.getDepartment(),

                // Earnings
                p.getBasicSalary(),
                p.getHra(),
                p.getTransportAllowance(),
                p.getOtherAllowances(),

                // 🆕 මේ පේළිය තමයි අඩුවෙලා තියෙන්නේ (p.getFuelAllowance())
                p.getFuelAllowance(),

                p.getGrossSalary(),

                // Deductions
                p.getEpfEmployee(),
                p.getWelfareDeduction(),
                p.getTotalDeductions(),
                // Net
                p.getNetPay(),
                // Employer
                p.getEpfEmployer(),
                p.getEtfEmployer(),
                p.getWelfareEmployer(),
                p.getCostToCompany(),
                // Rate snapshot
                p.getEpfEmployeeRate(),
                p.getEpfEmployerRate(),
                p.getEtfEmployerRate(),
                // Payment
                p.isPaid(),
                p.getPaidAt(),
                p.getPaymentMethod(),
                p.getPaymentReference()
        );
    }
}