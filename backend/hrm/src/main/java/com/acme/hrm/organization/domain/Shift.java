package com.acme.hrm.organization.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalTime;

@Entity
@Table(name = "shifts",
        uniqueConstraints = @UniqueConstraint(name = "uk_shifts_company_code", columnNames = {"company_id", "code"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Shift extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(nullable = false, length = 30)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Builder.Default
    @Column(name = "break_minutes", nullable = false)
    private int breakMinutes = 60;

    @Builder.Default
    @Column(name = "grace_minutes", nullable = false)
    private int graceMinutes = 10;

    @Builder.Default
    @Column(name = "half_day_hours", nullable = false, precision = 4, scale = 2)
    private BigDecimal halfDayHours = new BigDecimal("4.00");

    @Builder.Default
    @Column(name = "is_night_shift", nullable = false)
    private boolean isNightShift = false;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;

    // 🆕 Shift එකට අනුව මාසිකව වැඩ කරන පැය ගාණ (OT Divisor) ගණනය කිරීම
    @Transient
    public BigDecimal calculateMonthlyOtDivisor() {
        if (startTime == null || endTime == null) return new BigDecimal("240");

        long startMins = startTime.toSecondOfDay() / 60L;
        long endMins = endTime.toSecondOfDay() / 60L;

        // රෑ වැඩ (Night Shift) නම් ඊළඟ දවසට මාරු වෙනවා
        if (endMins <= startMins) {
            endMins += 24 * 60;
        }

        long totalMins = endMins - startMins;
        long workMins = totalMins - breakMinutes;

        if (workMins <= 0) workMins = 1; // 0 න් බෙදීම වැළැක්වීමට

        // දවසට වැඩ පැය = (වැඩ කරන මිනිත්තු) / 60
        BigDecimal dailyHours = BigDecimal.valueOf(workMins).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);

        // මාසයක දවස් 30 ලෙස ගණන් ගනී
        return dailyHours.multiply(new BigDecimal("30"));
    }

    // 🆕 මේක තමයි දැන් අපිට ඕන කරන අලුත් method එක (Daily Wage Payroll එකට)
    @Transient
    public BigDecimal getDailyWorkHours() {
        // Start සහ End Time දෙකම නැත්නම් default එක 8 පැයක් ගන්නවා
        if (startTime == null || endTime == null) return new BigDecimal("8.00");

        long startMins = startTime.toSecondOfDay() / 60L;
        long endMins = endTime.toSecondOfDay() / 60L;

        // රෑ වැඩ (Night Shift) නම් ඊළඟ දවසට මාරු වෙනවා
        if (endMins <= startMins) {
            endMins += 24 * 60;
        }

        long totalMins = endMins - startMins;
        // Break Time එක අඩු කරනවා
        long workMins = totalMins - breakMinutes;

        // පැය ගණන අඩුවෙන් 0ට වඩා අඩු නම් හෝ 0 නම් default එක 8 පැයක් ගන්නවා
        if (workMins <= 0) return new BigDecimal("8.00");

        // මිනිත්තු වලින් පැය ගණන හදනවා (උදා: 480 mins = 8.00 hours)
        return BigDecimal.valueOf(workMins).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
    }
}