package com.acme.hrm.leave.repository;

import com.acme.hrm.leave.domain.LeaveRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
    List<LeaveRequest> findByStatusOrderByCreatedAtDesc(String status);

    // 🆕 Payroll late/absent deduction සඳහා — period එකට overlap වෙන approved leaves
    @Query("SELECT lr FROM LeaveRequest lr " +
            "WHERE lr.employee.id = :employeeId " +
            "AND lr.status = :status " +
            "AND lr.startDate <= :periodEnd " +
            "AND lr.endDate >= :periodStart")
    List<LeaveRequest> findApprovedLeavesInPeriod(
            @Param("employeeId") Long employeeId,
            @Param("status") String status,
            @Param("periodStart") LocalDate periodStart,
            @Param("periodEnd") LocalDate periodEnd);
}