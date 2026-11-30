package com.acme.hrm.employee.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.*;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "employee_movements")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeMovement extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Enumerated(EnumType.STRING)
    @Column(name = "movement_type", nullable = false, length = 30)
    private MovementType movementType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private MovementStatus status = MovementStatus.PENDING;

    // ===== Old values (snapshot) =====
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "old_branch_id")
    private Branch oldBranch;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "old_department_id")
    private Department oldDepartment;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "old_designation_id")
    private Designation oldDesignation;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "old_grade_id")
    private Grade oldGrade;

    @Column(name = "old_basic_salary", precision = 12, scale = 2)
    private BigDecimal oldBasicSalary;

    // ===== New values (target) =====
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "new_branch_id")
    private Branch newBranch;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "new_department_id")
    private Department newDepartment;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "new_designation_id")
    private Designation newDesignation;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "new_grade_id")
    private Grade newGrade;

    @Column(name = "new_basic_salary", precision = 12, scale = 2)
    private BigDecimal newBasicSalary;

    // ===== Meta =====
    @Column(name = "effective_date", nullable = false)
    private LocalDate effectiveDate;

    @Column(length = 500)
    private String reason;

    @Column(length = 1000)
    private String notes;

    @Column(name = "requested_by_user_id") private Long requestedByUserId;
    @Column(name = "requested_at") private LocalDateTime requestedAt;
    @Column(name = "approved_by_user_id") private Long approvedByUserId;
    @Column(name = "approved_at") private LocalDateTime approvedAt;
    @Column(name = "rejected_by_user_id") private Long rejectedByUserId;
    @Column(name = "rejected_at") private LocalDateTime rejectedAt;
    @Column(name = "rejection_reason", length = 500) private String rejectionReason;
    @Column(name = "applied_at") private LocalDateTime appliedAt;
}