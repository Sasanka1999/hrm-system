package com.acme.hrm.organization.repository;

import com.acme.hrm.organization.domain.CompanyHrSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CompanyHrSettingsRepository extends JpaRepository<CompanyHrSettings, Long> {
    Optional<CompanyHrSettings> findByCompanyId(Long companyId);
}