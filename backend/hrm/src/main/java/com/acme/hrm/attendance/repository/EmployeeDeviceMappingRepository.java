package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.EmployeeDeviceMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmployeeDeviceMappingRepository extends JpaRepository<EmployeeDeviceMapping, Long> {
    List<EmployeeDeviceMapping> findByDeviceIdAndDeletedFalse(Long deviceId);
    boolean existsByEmployeeIdAndDeviceIdAndDeletedFalse(Long employeeId, Long deviceId);
}