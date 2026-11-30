package com.acme.hrm.attendance.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "holidays", uniqueConstraints = @UniqueConstraint(name = "uk_holiday_date", columnNames = "holiday_date"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Holiday extends BaseEntity {

    @Column(name = "holiday_date", nullable = false)
    private LocalDate holidayDate;

    @Column(nullable = false, length = 150)
    private String name;

    @Builder.Default
    @Column(name = "holiday_type", nullable = false, length = 30)
    private String holidayType = "PUBLIC";

}