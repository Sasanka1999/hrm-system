package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.EmployeeDeviceMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EmployeeDeviceMappingRepository extends JpaRepository<EmployeeDeviceMapping, Long> {

    List<EmployeeDeviceMapping> findByDeviceIdAndDeletedFalse(Long deviceId);

    boolean existsByEmployeeIdAndDeviceIdAndDeletedFalse(Long employeeId, Long deviceId);

    // ✅ FIX: m.isDeleted → m.deleted (entity property එකට match කරලා)
    // e.deleted කියන එකත් Employee entity එකේ property එකට match වෙන්න ඕනේ (පහල note බලන්න)
    @Query("SELECT m FROM EmployeeDeviceMapping m " +
            "JOIN FETCH m.employee e " +
            "WHERE m.device.id = :deviceId " +
            "AND m.deleted = false " +
            "AND e.deleted = false")
    List<EmployeeDeviceMapping> findByDeviceIdAndDeletedFalseWithValidEmployee(@Param("deviceId") Long deviceId);
}