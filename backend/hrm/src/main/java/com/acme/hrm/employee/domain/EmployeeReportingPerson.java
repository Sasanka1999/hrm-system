package com.acme.hrm.employee.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "employee_reporting_persons")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeReportingPerson extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporting_person_id", nullable = false)
    private Employee reportingPerson;

    @Column(name = "approval_level", nullable = false)
    private int approvalLevel;
}