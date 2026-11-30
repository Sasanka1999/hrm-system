package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.AttendanceDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AttendanceDeviceRepository extends JpaRepository<AttendanceDevice, Long> {
    Optional<AttendanceDevice> findBySerialNumber(String serialNumber);
}