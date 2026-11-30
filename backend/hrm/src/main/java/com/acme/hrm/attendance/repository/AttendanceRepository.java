package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByEmployeeIdOrderByPunchTimeDesc(Long employeeId);

    // අද දවසේ අන්තිම Punch එක හොයාගන්න (IN ද OUT ද බලන්න)
    Attendance findTopByEmployeeIdOrderByPunchTimeDesc(Long employeeId);

    List<Attendance> findByBranchIdOrderByPunchTimeDesc(Long branchId);

    List<Attendance> findByEmployeeIdAndPunchTimeBetween(Long employeeId, LocalDateTime start, LocalDateTime end);

}