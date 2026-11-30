package com.acme.hrm.attendance.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.organization.domain.Branch;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "attendances")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Attendance extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "branch_id")
    private Branch branch;

    @Column(name = "punch_time", nullable = false)
    private LocalDateTime punchTime;

    @Column(name = "punch_type", nullable = false, length = 20)
    private String punchType; // IN හෝ OUT

    @Column(nullable = false, precision = 10, scale = 8)
    private java.math.BigDecimal latitude;

    @Column(nullable = false, precision = 11, scale = 8)
    private java.math.BigDecimal longitude;

    @Column(name = "distance_from_branch", nullable = false)
    private double distanceFromBranch;

    @Column(nullable = false, length = 20)
    private String status; // VALID හෝ OUT_OF_FENCE

    @Column(length = 255)
    private String reason;
}