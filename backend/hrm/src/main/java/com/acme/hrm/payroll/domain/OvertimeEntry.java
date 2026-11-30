package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "overtime_entries")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OvertimeEntry extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    // මාසෙ අනුව Filter කරන්න මේක තියෙන්න ඕනේ
    @Column(name = "period_year", nullable = false)
    private Integer periodYear;

    @Column(name = "period_month", nullable = false)
    private Integer periodMonth;

    // 🆕 අලුතෙන් දාන දේවල් (Error එක එන්නේ මේවා නැති නිසා)
    @Column(name = "ot_date", nullable = false)
    private LocalDate otDate;

    @Column(nullable = false, length = 255)
    private String reason;

    @Builder.Default
    @Column(nullable = false, precision = 6, scale = 2)
    private BigDecimal hours = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String status = "PENDING"; // PENDING, APPROVED, REJECTED

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approver_id")
    private Employee approver;

    @Column(name = "approver_comment", length = 500)
    private String approverComment;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;
}