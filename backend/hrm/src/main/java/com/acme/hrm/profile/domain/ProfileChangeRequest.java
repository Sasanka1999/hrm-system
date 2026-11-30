package com.acme.hrm.profile.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "profile_change_requests")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProfileChangeRequest extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Enumerated(EnumType.STRING)
    @Column(name = "change_type", nullable = false, length = 50)
    private ProfileChangeType changeType;

    @Column(name = "request_data", nullable = false, columnDefinition = "TEXT")
    private String requestData; // JSON

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_approver_id")
    private Employee currentApprover;

    @Column(name = "admin_comment", length = 500)
    private String adminComment;
}