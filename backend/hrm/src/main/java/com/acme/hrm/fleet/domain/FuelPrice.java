package com.acme.hrm.fleet.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "fuel_prices")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class FuelPrice extends BaseEntity {

    @Column(name = "fuel_type", nullable = false, length = 20)
    private String fuelType; // PETROL_92, PETROL_95, DIESEL, SUPER_DIESEL

    @Column(name = "price_per_liter", nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerLiter;

    @Column(name = "effective_date", nullable = false)
    private LocalDate effectiveDate;
}