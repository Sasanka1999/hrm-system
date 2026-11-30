package com.acme.hrm.fleet.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "employee_fuel_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeFuelSetting extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false, unique = true)
    private Employee employee;

    @Column(name = "allowance_type", nullable = false, length = 30)
    private String allowanceType; // NONE, FIXED, DISTANCE, LITERS

    @Column(name = "fixed_amount", precision = 10, scale = 2)
    private BigDecimal fixedAmount = BigDecimal.ZERO;

    @Column(name = "rate_per_km", precision = 10, scale = 2)
    private BigDecimal ratePerKm = BigDecimal.ZERO;

    @Column(name = "max_monthly_limit", precision = 10, scale = 2)
    private BigDecimal maxMonthlyLimit = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "fuel_quota_liters", precision = 10, scale = 2)
    private BigDecimal fuelQuotaLiters = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "km_per_liter", precision = 10, scale = 2)
    private BigDecimal kmPerLiter = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "vehicle_type", length = 20)
    private String vehicleType = "PERSONAL";

    @Column(name = "assigned_vehicle_no", length = 50)
    private String assignedVehicleNo;

    // 🆕 V100 එකෙන් එකතු කළ අලුත් field එක
    @Builder.Default
    @Column(name = "payment_day")
    private Integer paymentDay = 0;
}