package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.DeviceCommand;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DeviceCommandRepository extends JpaRepository<DeviceCommand, Long> {
    List<DeviceCommand> findBySerialNumberAndDeletedFalseOrderByIdAsc(String serialNumber);
}