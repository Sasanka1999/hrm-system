package com.acme.hrm.fleet.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.Company;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "company_fleet_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CompanyFleetSettings extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false, unique = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "branches", "employees"})
    private Company company;

    @Builder.Default
    @Column(name = "fuel_payment_day")
    private Integer fuelPaymentDay = 25;
}