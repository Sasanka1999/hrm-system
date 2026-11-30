package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.AttendanceAdjustment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AttendanceAdjustmentRepository extends JpaRepository<AttendanceAdjustment, Long> {
    List<AttendanceAdjustment> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
}