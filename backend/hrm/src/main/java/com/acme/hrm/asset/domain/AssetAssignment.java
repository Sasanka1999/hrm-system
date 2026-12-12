package com.acme.hrm.asset.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity // ðŸ†• à¶¸à·šà¶š à¶…à¶±à·’à·€à·à¶»à·Šà¶ºà¶ºà·™à¶±à·Š à¶­à·’à¶ºà·™à¶±à·Šà¶± à¶•à¶±à·š
@Table(name = "asset_assignments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AssetAssignment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "asset_id", nullable = false)
    private Asset asset;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "assigned_date", nullable = false)
    private LocalDate assignedDate;

    @Column(name = "returned_date")
    private LocalDate returnedDate;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "ACTIVE"; // ACTIVE, RETURNED

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(nullable = false)
    @Builder.Default
    private Integer quantityTaken = 1;

    @Column(name = "return_condition", length = 20)
    private String returnCondition;

    @Column(name = "return_remarks", columnDefinition = "TEXT")
    private String returnRemarks;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "transferred_to_employee_id")
    private Employee transferredToEmployee;

    @Column(name = "transferred_date")
    private LocalDate transferredDate;
}
