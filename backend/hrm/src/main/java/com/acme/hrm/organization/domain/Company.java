package com.acme.hrm.organization.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "companies",
        uniqueConstraints = @UniqueConstraint(name = "uk_companies_code", columnNames = "code"))
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Company extends BaseEntity {

    @Column(nullable = false, length = 30)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    private String legalName;
    private String registrationNo;
    private String taxNo;
    private String email;
    private String phone;
    private String logoUrl;
    private String addressLine1;
    private String addressLine2;
    private String city;
    private String state;
    private String postalCode;
    private String country;

    @Column(nullable = false, length = 3)
    @Builder.Default
    private String currencyCode = "LKR";

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String timezone = "Asia/Colombo";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_company_id")
    private Company parentCompany;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;
}