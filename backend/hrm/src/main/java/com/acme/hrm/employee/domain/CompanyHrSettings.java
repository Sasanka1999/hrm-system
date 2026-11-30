package com.acme.hrm.organization.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "company_hr_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CompanyHrSettings extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false, unique = true)
    private Company company;

    @Column(name = "default_probation_months")
    private Integer defaultProbationMonths = 6;

    @Column(name = "max_probation_extension_months")
    private Integer maxProbationExtensionMonths = 3;

    @Column(name = "probation_notification_days")
    private Integer probationNotificationDays = 7;
}