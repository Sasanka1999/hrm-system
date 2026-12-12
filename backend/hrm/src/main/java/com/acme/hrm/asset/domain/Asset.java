package com.acme.hrm.asset.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.Company;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "assets")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Asset extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private AssetCategory category;

    @Column(name = "asset_name", nullable = false, length = 150)
    private String assetName;

    @Column(name = "serial_number", nullable = false, unique = true, length = 100)
    private String serialNumber;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "AVAILABLE"; // AVAILABLE, ASSIGNED, MAINTENANCE, RETIRED

    @Column(name = "purchase_date")
    private LocalDate purchaseDate;

    @Column(columnDefinition = "TEXT")
    private String notes;

    // ... à¶…à¶±à·’à¶­à·Š imports ...
    @Column(nullable = false)
    @Builder.Default
    private Integer totalQuantity = 1;

    @Column(nullable = false)
    @Builder.Default
    private Integer availableQuantity = 1;

    @Column(name = "maintenance_quantity", nullable = false)
    @Builder.Default
    private Integer maintenanceQuantity = 0;

    @Column(name = "lost_quantity", nullable = false)
    @Builder.Default
    private Integer lostQuantity = 0;

    @Column(name = "is_group_asset", nullable = false)
    @Builder.Default
    private boolean isGroupAsset = false;

    // ... imports ...
    @Column(columnDefinition = "TEXT")
    private String details; // ðŸ†• SIM Number, Size à·€à¶œà·š à¶¯à·šà·€à¶½à·Š JSON à·€à·’à¶¯à·’à¶ºà¶§ à¶­à·’à¶ºà·à¶œà¶±à·Šà¶±
}
