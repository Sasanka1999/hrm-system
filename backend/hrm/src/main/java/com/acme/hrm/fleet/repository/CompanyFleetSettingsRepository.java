package com.acme.hrm.fleet.repository;

import com.acme.hrm.fleet.domain.CompanyFleetSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CompanyFleetSettingsRepository extends JpaRepository<CompanyFleetSettings, Long> {
    Optional<CompanyFleetSettings> findByCompanyId(Long companyId);
}