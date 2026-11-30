package com.acme.hrm.employee.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "probation_reviews")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProbationReview extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewer_id", nullable = false)
    private Employee reviewer;

    @Column(name = "review_date", nullable = false)
    private LocalDate reviewDate;

    @Column(nullable = false)
    private String status; // PENDING, CONFIRMED, EXTENDED, TERMINATED

    @Column(name = "extension_months")
    private Integer extensionMonths;

    @Column(columnDefinition = "TEXT")
    private String comments;
}