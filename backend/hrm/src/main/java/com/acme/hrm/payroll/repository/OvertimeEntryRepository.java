package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.OvertimeEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface OvertimeEntryRepository extends JpaRepository<OvertimeEntry, Long> {
    List<OvertimeEntry> findByEmployeeIdOrderByPeriodYearDescPeriodMonthDesc(Long employeeId);

    Optional<OvertimeEntry> findByEmployeeIdAndPeriodYearAndPeriodMonth(Long employeeId, Integer year, Integer month);

    Optional<OvertimeEntry> findByEmployeeIdAndPeriodYearAndPeriodMonthAndStatus(
            Long employeeId, Integer year, Integer month, String status);

    List<OvertimeEntry> findByApproverIdAndStatusOrderByCreatedAtDesc(Long approverId, String status);

    // 🆕 අලුත් දේ: දත්ත ගණනය කිරීම සඳහා Date Range එකක් ඇතුළත Approved OT පැය ගණන එකතුව ගන්න
    @Query("SELECT COALESCE(SUM(o.hours), 0) FROM OvertimeEntry o WHERE o.employee.id = :employeeId AND o.otDate BETWEEN :startDate AND :endDate AND o.status = 'APPROVED'")
    BigDecimal findTotalApprovedOtHours(@Param("employeeId") Long employeeId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    // 🆕 මේක තමයි OT Excel එකට පැය ගණන ගන්න පාවිච්චි කරන්නේ
    List<OvertimeEntry> findAllByEmployeeIdAndPeriodYearAndPeriodMonthAndStatus(
            Long employeeId, Integer year, Integer month, String status);
}