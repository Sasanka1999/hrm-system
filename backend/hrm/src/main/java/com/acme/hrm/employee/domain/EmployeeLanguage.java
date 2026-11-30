package com.acme.hrm.employee.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "employee_languages")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeLanguage extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(nullable = false, length = 50)
    private String language;

    @Builder.Default
    @Column(nullable = false, length = 30)
    private String proficiency = "INTERMEDIATE";
}