package com.acme.hrm.security.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "role_permissions",
        uniqueConstraints = @UniqueConstraint(name = "uk_role_permissions_role_menu", columnNames = {"role_id", "menu_id"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RolePermission extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "menu_id", nullable = false)
    private Menu menu;

    @Column(name = "can_view",   nullable = false) private boolean canView;
    @Column(name = "can_add",    nullable = false) private boolean canAdd;
    @Column(name = "can_update", nullable = false) private boolean canUpdate;
    @Column(name = "can_delete", nullable = false) private boolean canDelete;
}