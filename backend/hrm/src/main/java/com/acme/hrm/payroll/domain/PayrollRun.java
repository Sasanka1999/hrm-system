package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.Company;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payroll_runs")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PayrollRun extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(name = "period_year", nullable = false)
    private Integer periodYear;

    @Column(name = "period_month", nullable = false)
    private Integer periodMonth;

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String status = "DRAFT"; // DRAFT | APPROVED | PAID

    @Builder.Default
    @Column(name = "total_gross", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalGross = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "total_deductions", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalDeductions = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "total_net", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalNet = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "total_employees", nullable = false)
    private Integer totalEmployees = 0;

    @Column(name = "generated_by", length = 100)
    private String generatedBy;

    @Column(name = "generated_at")
    private LocalDateTime generatedAt;

    @Column(name = "approved_by", length = 100)
    private String approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(length = 500)
    private String notes;

    // 🆕 Monthly Deduction Toggles (Admin/Finance Manager තීරණය කරන)
    @Builder.Default
    @Column(name = "apply_late_deductions", nullable = false)
    private boolean applyLateDeductions = true;

    @Builder.Default
    @Column(name = "apply_absent_deductions", nullable = false)
    private boolean applyAbsentDeductions = true;

    @Builder.Default
    @Column(name = "apply_oof_deductions", nullable = false)
    private boolean applyOofDeductions = true;

    // මේක එකතු කරන්න
    @Builder.Default
    @Column(name = "run_for_payment_day", nullable = false)
    private Integer runForPaymentDay = 0; // 0 = Full Payroll, 10 = Allowances on 10th
}