package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.WeeklyPayslip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WeeklyPayslipRepository extends JpaRepository<WeeklyPayslip, Long> {
    List<WeeklyPayslip> findByWeeklyRunId(Long weeklyRunId);

    // 🆕 අලුත් Query එක: Employee, Designation සහ Bank Details එකම පාරට Load කරනවා
    @Query("SELECT p FROM WeeklyPayslip p " +
            "JOIN FETCH p.employee e " +
            "LEFT JOIN FETCH e.bankDetails " +
            "LEFT JOIN FETCH e.designation " +
            "WHERE p.weeklyRun.id = :runId")
    List<WeeklyPayslip> findByWeeklyRunIdWithDetails(@Param("runId") Long runId);
}