package com.acme.hrm.security.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "user_permissions",
        uniqueConstraints = @UniqueConstraint(name = "uk_user_permissions_user_menu", columnNames = {"user_id", "menu_id"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserPermission extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "menu_id", nullable = false)
    private Menu menu;

    @Column(name = "can_view",   nullable = false) private boolean canView;
    @Column(name = "can_add",    nullable = false) private boolean canAdd;
    @Column(name = "can_update", nullable = false) private boolean canUpdate;
    @Column(name = "can_delete", nullable = false) private boolean canDelete;
}