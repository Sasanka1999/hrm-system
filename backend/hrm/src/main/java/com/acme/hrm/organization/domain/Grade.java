package com.acme.hrm.organization.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "grades",
        uniqueConstraints = @UniqueConstraint(name = "uk_grades_company_code", columnNames = {"company_id", "code"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Grade extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(nullable = false, length = 30)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false)
    @Builder.Default
    private int level = 1;

    private BigDecimal minSalary;
    private BigDecimal maxSalary;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;
}