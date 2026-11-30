package com.acme.hrm.leave.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "leave_balances", uniqueConstraints = @UniqueConstraint(columnNames = {"employee_id", "leave_type", "year"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeaveBalance extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "leave_type", nullable = false, length = 50)
    private String leaveType;

    // 🆕 int වෙනුවට Double ලෙස වෙනස් කළා (0.5, 0.25 වගේ අගයන් සඳහා)
    @Column(name = "total_days", nullable = false)
    private Double totalDays;

    @Builder.Default
    @Column(name = "used_days", nullable = false)
    private Double usedDays = 0.0; // Default අගය 0.0 කළා

    @Column(nullable = false)
    private int year;
}