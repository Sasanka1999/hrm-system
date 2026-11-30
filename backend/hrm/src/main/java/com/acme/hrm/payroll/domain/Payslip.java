package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payslips")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Payslip extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payroll_run_id", nullable = false)
    private PayrollRun payrollRun;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "emp_no", nullable = false, length = 30)
    private String empNo;

    @Column(name = "employee_name", nullable = false, length = 200)
    private String employeeName;

    @Column(length = 100)
    private String designation;

    @Column(length = 100)
    private String department;

    // --- Earnings ---
    @Column(name = "basic_salary", nullable = false, precision = 12, scale = 2)
    private BigDecimal basicSalary;

    @Builder.Default
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal hra = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "transport_allowance", nullable = false, precision = 12, scale = 2)
    private BigDecimal transportAllowance = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "other_allowances", nullable = false, precision = 12, scale = 2)
    private BigDecimal otherAllowances = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "overtime_pay", nullable = false, precision = 12, scale = 2)
    private BigDecimal overtimePay = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "fuel_allowance", nullable = false, precision = 12, scale = 2)
    private BigDecimal fuelAllowance = BigDecimal.ZERO;

    @Column(name = "gross_salary", nullable = false, precision = 12, scale = 2)
    private BigDecimal grossSalary;

    // --- Deductions ---
    @Builder.Default
    @Column(name = "epf_employee", nullable = false, precision = 12, scale = 2)
    private BigDecimal epfEmployee = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "welfare_deduction", nullable = false, precision = 12, scale = 2)
    private BigDecimal welfareDeduction = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "loan_deduction", nullable = false, precision = 12, scale = 2)
    private BigDecimal loanDeduction = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "custom_deduction", nullable = false, precision = 12, scale = 2)
    private BigDecimal customDeduction = BigDecimal.ZERO;

    // 🆕 Late, Absent, OOF Deductions (මේවා තමයි අඩු වෙලා තිබ්බේ)
    @Builder.Default
    @Column(name = "late_deduction", nullable = false, precision = 12, scale = 2)
    private BigDecimal lateDeduction = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "absent_deduction", nullable = false, precision = 12, scale = 2)
    private BigDecimal absentDeduction = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "oof_deduction", nullable = false, precision = 12, scale = 2)
    private BigDecimal oofDeduction = BigDecimal.ZERO;

    @Column(name = "custom_deduction_notes", length = 500)
    private String customDeductionNotes;

    // 🆕 PAYE Tax (Income Tax)
    @Builder.Default
    @Column(name = "paye_tax", nullable = false, precision = 12, scale = 2)
    private BigDecimal payeTax = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "total_deductions", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalDeductions = BigDecimal.ZERO;

    // --- Net ---
    @Column(name = "net_pay", nullable = false, precision = 12, scale = 2)
    private BigDecimal netPay;

    // --- Employer Contributions ---
    @Builder.Default
    @Column(name = "epf_employer", nullable = false, precision = 12, scale = 2)
    private BigDecimal epfEmployer = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "etf_employer", nullable = false, precision = 12, scale = 2)
    private BigDecimal etfEmployer = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "welfare_employer", nullable = false, precision = 12, scale = 2)
    private BigDecimal welfareEmployer = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "cost_to_company", nullable = false, precision = 12, scale = 2)
    private BigDecimal costToCompany = BigDecimal.ZERO;

    // --- Rate Snapshot ---
    @Column(name = "epf_employee_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal epfEmployeeRate;

    @Column(name = "epf_employer_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal epfEmployerRate;

    @Column(name = "etf_employer_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal etfEmployerRate;

    // --- Payment ---
    @Builder.Default
    @Column(nullable = false)
    private boolean paid = false;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "payment_method", length = 50)
    private String paymentMethod;

    @Column(name = "payment_reference", length = 100)
    private String paymentReference;
}