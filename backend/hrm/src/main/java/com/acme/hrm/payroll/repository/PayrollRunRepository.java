package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.PayrollRun;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PayrollRunRepository extends JpaRepository<PayrollRun, Long> {

    List<PayrollRun> findAllByOrderByPeriodYearDescPeriodMonthDesc();

    @Query(value = """
    SELECT id
    FROM payroll_runs
    WHERE company_id = :companyId
      AND period_year = :year
      AND period_month = :month
      AND run_for_payment_day = :day
    """, nativeQuery = true)
    Optional<Long> findAnyPayrollRunId(
            @Param("companyId") Long companyId,
            @Param("year") Integer year,
            @Param("month") Integer month,
            @Param("day") Integer day
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = """
    UPDATE payroll_runs
    SET is_deleted = 0
    WHERE id = :id
      AND is_deleted = 1
    """, nativeQuery = true)
    int restoreSoftDeletedRun(@Param("id") Long id);

    // 🆕 Soft-deleted ඒවාද සොයාගැනීමට Native Query
    @Query(value = "SELECT * FROM payroll_runs WHERE company_id = :companyId AND period_year = :year AND period_month = :month AND run_for_payment_day = :day", nativeQuery = true)
    Optional<PayrollRun> findAnyByCompanyIdAndPeriodYearAndPeriodMonthAndRunForPaymentDay(
            @Param("companyId") Long companyId,
            @Param("year") Integer year,
            @Param("month") Integer month,
            @Param("day") Integer day
    );
}