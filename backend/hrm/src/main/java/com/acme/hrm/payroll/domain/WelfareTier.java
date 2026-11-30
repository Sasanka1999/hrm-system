package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "welfare_tiers")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WelfareTier extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "settings_id", nullable = false)
    private CompanyPayrollSettings settings;

    @Column(name = "min_salary", nullable = false, precision = 12, scale = 2)
    private BigDecimal minSalary;

    @Column(name = "max_salary", precision = 12, scale = 2)
    private BigDecimal maxSalary;

    @Column(name = "employee_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal employeeRate;

    @Column(name = "employer_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal employerRate;
}