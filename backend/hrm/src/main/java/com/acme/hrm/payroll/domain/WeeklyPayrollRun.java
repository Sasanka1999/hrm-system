package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.Company;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "weekly_payroll_runs")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WeeklyPayrollRun extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "DRAFT"; // DRAFT, PROCESSED, PAID

    @Column(name = "total_gross_amount", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalGrossAmount = BigDecimal.ZERO;

    @Column(name = "total_net_amount", precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalNetAmount = BigDecimal.ZERO;
}