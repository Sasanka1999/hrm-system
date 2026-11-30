package com.acme.hrm.fleet.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "meter_readings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MeterReading extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "reading_date", nullable = false)
    private LocalDate readingDate;

    @Column(name = "odometer_value", nullable = false, precision = 12, scale = 2)
    private BigDecimal odometerValue;

    @Column(name = "photo_url")
    private String photoUrl;

    @Column(name = "is_ai_verified")
    private boolean isAiVerified = false;

    @Column(name = "reading_type", nullable = false, length = 20)
    private String readingType; // START, END
}