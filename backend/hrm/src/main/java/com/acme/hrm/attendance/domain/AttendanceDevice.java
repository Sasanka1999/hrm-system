package com.acme.hrm.attendance.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "attendance_devices")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AttendanceDevice extends BaseEntity {

    @Column(name = "serial_number", nullable = false, unique = true, length = 50)
    private String serialNumber;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 150)
    private String location;

    @Column(name = "last_ping_time")
    private LocalDateTime lastPingTime;

    @Column(name = "ip_address", length = 50)
    private String ipAddress;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private boolean active = true;
}