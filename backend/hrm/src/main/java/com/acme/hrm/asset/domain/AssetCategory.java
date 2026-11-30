package com.acme.hrm.asset.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "asset_categories")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AssetCategory extends BaseEntity {

    // 🆕 Company field එක අයින් කළා
    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 255)
    private String description;

    // ... අනිත් fields ටික එහෙමම තියන්න ...
    @Column(columnDefinition = "TEXT")
    private String fields; // 🆕 Store JSON array of field names. e.g. ["Serial Number", "Size"]
}