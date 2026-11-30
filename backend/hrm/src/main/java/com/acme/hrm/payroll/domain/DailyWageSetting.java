package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.Company;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "daily_wage_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DailyWageSetting extends BaseEntity {
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false, unique = true)
    private Company company;

    @Column(name = "ot_multiplier", nullable = false, precision = 4, scale = 2)
    @Builder.Default
    private BigDecimal otMultiplier = new BigDecimal("1.50");

    // 🆕 අලුත් fields දෙක
    @Column(name = "ot_grace_minutes", nullable = false)
    @Builder.Default
    private Integer otGraceMinutes = 20;

    @Column(name = "default_break_minutes", nullable = false)
    @Builder.Default
    private Integer defaultBreakMinutes = 60;
}