package com.acme.hrm.employee.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "pending_employee_reporting_persons",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_pending_reporting_employee_level",
            columnNames = {"employee_id", "approval_level"}
        )
    },
    indexes = {
        @Index(
            name = "idx_pending_reporting_lookup",
            columnList = "reporting_emp_no"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PendingEmployeeReportingPerson extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "reporting_emp_no", nullable = false, length = 30)
    private String reportingEmpNo;

    @Column(name = "approval_level", nullable = false)
    private int approvalLevel;
}