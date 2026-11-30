package com.acme.hrm.calendar.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.organization.domain.Company;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "calendar_events")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CalendarEvent extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    // Employee කෙනෙකුට පමණක් අදාළ නම් මේක දානවා. Company-wide නම් Null.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;

    @Column(name = "event_type", nullable = false, length = 50)
    private String eventType; // TASK, MEETING, REMINDER, HOLIDAY, PERSONAL

    @Builder.Default
    @Column(name = "is_all_day")
    private boolean isAllDay = false;

    @Builder.Default
    @Column(name = "is_completed")
    private boolean isCompleted = false;

    @Column(name = "created_by")
    private Long createdBy;
}