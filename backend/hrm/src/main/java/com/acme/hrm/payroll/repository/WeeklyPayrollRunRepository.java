package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.WeeklyPayrollRun;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface WeeklyPayrollRunRepository extends JpaRepository<WeeklyPayrollRun, Long> {
    List<WeeklyPayrollRun> findByCompanyIdOrderByStartDateDesc(Long companyId);

    // 🆕 isDeleted කොටස අයින් කළා
    boolean existsByCompanyIdAndStartDateAndEndDate(Long companyId, LocalDate startDate, LocalDate endDate);
}