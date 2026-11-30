package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.Company;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Table(name = "company_payroll_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CompanyPayrollSettings extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false, unique = true)
    private Company company;

    @Builder.Default
    @Column(name = "epf_employee_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal epfEmployeeRate = new BigDecimal("8.00");

    @Builder.Default
    @Column(name = "epf_employer_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal epfEmployerRate = new BigDecimal("12.00");

    @Builder.Default
    @Column(name = "etf_employer_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal etfEmployerRate = new BigDecimal("3.00");

    @Builder.Default
    @Column(name = "welfare_deduction", nullable = false, precision = 12, scale = 2)
    private BigDecimal welfareDeduction = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "welfare_employer_contribution", nullable = false, precision = 12, scale = 2)
    private BigDecimal welfareEmployerContribution = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "ot_multiplier", nullable = false, precision = 5, scale = 2)
    private BigDecimal otMultiplier = new BigDecimal("1.50");

    @Builder.Default
    @Column(name = "ot_divisor", nullable = false, precision = 5, scale = 2)
    private BigDecimal otDivisor = new BigDecimal("240.00");

    @Builder.Default
    @Column(name = "ot_grace_period_minutes", nullable = false)
    private Integer otGracePeriodMinutes = 20;

    @Builder.Default
    @Column(name = "late_free_days_per_month")
    private Integer lateFreeDaysPerMonth = 3;

    @Builder.Default
    @Column(name = "late_deduction_type", length = 20)
    private String lateDeductionType = "FIXED";

    @Builder.Default
    @Column(name = "late_fixed_amount", precision = 12, scale = 2)
    private BigDecimal lateFixedAmount = new BigDecimal("500.00");

    @Builder.Default
    @Column(name = "absent_divisor", precision = 5, scale = 2)
    private BigDecimal absentDivisor = new BigDecimal("30.00");

    // Schedule Dates
    @Builder.Default
    @Column(name = "salary_payment_day", nullable = false)
    private Integer salaryPaymentDay = 25;

    @Builder.Default
    @Column(name = "attendance_cutoff_day", nullable = false)
    private Integer attendanceCutoffDay = 20;

    @Builder.Default
    @Column(name = "payroll_processing_day", nullable = false)
    private Integer payrollProcessingDay = 23;

    // 🆕 Fuel Prices & Allowance Settings
    @Builder.Default
    @Column(name = "petrol_price", precision = 10, scale = 2)
    private BigDecimal petrolPrice = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "diesel_price", precision = 10, scale = 2)
    private BigDecimal dieselPrice = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "fuel_payment_day")
    private Integer fuelPaymentDay = 25;

    @OneToMany(mappedBy = "settings", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<WelfareTier> welfareTiers = new ArrayList<>();
}