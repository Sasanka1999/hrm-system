package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.DailyWageSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DailyWageSettingRepository extends JpaRepository<DailyWageSetting, Long> {
    Optional<DailyWageSetting> findByCompanyId(Long companyId);
}
