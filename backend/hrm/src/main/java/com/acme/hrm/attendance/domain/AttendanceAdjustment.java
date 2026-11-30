package com.acme.hrm.attendance.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "attendance_adjustments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AttendanceAdjustment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "punch_time", nullable = false)
    private LocalDateTime punchTime;

    @Column(name = "punch_type", nullable = false, length = 20)
    private String punchType; // IN or OUT

    @Column(nullable = false, length = 500)
    private String reason;

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_approver_id")
    private Employee currentApprover;
}