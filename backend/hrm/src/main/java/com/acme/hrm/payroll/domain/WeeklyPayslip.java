package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "weekly_payslips")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WeeklyPayslip extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "weekly_run_id", nullable = false)
    private WeeklyPayrollRun weeklyRun;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    // භාගික දවස් ගණන (උදා: 4.75)
    @Column(name = "days_worked", nullable = false, precision = 5, scale = 2)
    private BigDecimal daysWorked;

    @Column(name = "daily_rate", nullable = false, precision = 10, scale = 2)
    private BigDecimal dailyRate;

    @Column(name = "basic_earning", nullable = false, precision = 12, scale = 2)
    private BigDecimal basicEarning;

    @Column(name = "ot_hours", precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal otHours = BigDecimal.ZERO;

    @Column(name = "ot_amount", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal otAmount = BigDecimal.ZERO;

    // 🆕 Transport Allowance
    @Column(name = "transport_allowance", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal transportAllowance = BigDecimal.ZERO;

    // EPF ගණනය වෙන්නේ Basic + OT වලින් විතරයි
    @Column(name = "epf_deduction", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal epfDeduction = BigDecimal.ZERO;

    @Column(name = "net_salary", nullable = false, precision = 12, scale = 2)
    private BigDecimal netSalary;

    @Column(name = "present_days")
    private Integer presentDays;
}