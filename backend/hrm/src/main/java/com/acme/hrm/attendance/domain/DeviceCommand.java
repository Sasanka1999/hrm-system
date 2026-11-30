package com.acme.hrm.attendance.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "device_commands")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DeviceCommand extends BaseEntity {

    @Column(name = "serial_number", nullable = false, length = 50)
    private String serialNumber;

    @Column(nullable = false, length = 500)
    private String command;
}