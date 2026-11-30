package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.CompanyPayrollSettings;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CompanyPayrollSettingsRepository extends JpaRepository<CompanyPayrollSettings, Long> {

    // 🆕 EntityGraph මගින් welfareTiers එක එකවරම Load කරයි
    @EntityGraph(attributePaths = {"welfareTiers"})
    Optional<CompanyPayrollSettings> findByCompanyId(Long companyId);
}