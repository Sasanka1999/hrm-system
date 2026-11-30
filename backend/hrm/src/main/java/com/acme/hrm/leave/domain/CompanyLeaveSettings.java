package com.acme.hrm.leave.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.Company;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "company_leave_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CompanyLeaveSettings extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false, unique = true)
    private Company company;

    @Builder.Default
    @Column(name = "annual_leaves", nullable = false)
    private int annualLeaves = 14;

    @Builder.Default
    @Column(name = "casual_leaves", nullable = false)
    private int casualLeaves = 7;

    @Builder.Default
    @Column(name = "sick_leaves", nullable = false)
    private int sickLeaves = 14;

    @Builder.Default
    @Column(name = "saturday_half_day", nullable = false)
    private boolean saturdayHalfDay = false;

    @Builder.Default
    @Column(name = "sunday_working", nullable = false)
    private boolean sundayWorking = false;

    // 🆕 අලුතෙන් එකතු කළ fields දෙක
    @Builder.Default
    @Column(name = "saturday_first_two_off", nullable = false)
    private boolean saturdayFirstTwoOff = true;

    @Builder.Default
    @Column(name = "saturday_last_half_day", nullable = false)
    private boolean saturdayLastHalfDay = true;
}