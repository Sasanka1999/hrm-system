
package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.Payslip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PayslipRepository extends JpaRepository<Payslip, Long> {

    List<Payslip> findByPayrollRunIdOrderByEmpNoAsc(Long payrollRunId);

    Optional<Payslip> findByPayrollRunIdAndEmployeeId(
            Long payrollRunId,
            Long employeeId
    );

    List<Payslip> findByEmployeeIdOrderByPayrollRunPeriodYearDescPayrollRunPeriodMonthDesc(
            Long employeeId
    );

    /**
     * Count all payslips, including soft-deleted records.
     * Native SQL bypasses BaseEntity @SQLRestriction.
     */
    @Query(value = """
            SELECT COUNT(*)
            FROM payslips
            WHERE payroll_run_id = :runId
            """, nativeQuery = true)
    long countAllByPayrollRunIdIncludingDeleted(
            @Param("runId") Long runId
    );
}
