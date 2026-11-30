package com.acme.hrm.leave.repository;

import com.acme.hrm.leave.domain.CompanyLeaveSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CompanyLeaveSettingsRepository extends JpaRepository<CompanyLeaveSettings, Long> {
    Optional<CompanyLeaveSettings> findByCompanyId(Long companyId);
}