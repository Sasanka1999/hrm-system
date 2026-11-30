package com.acme.hrm.fleet.repository;

import com.acme.hrm.fleet.domain.EmployeeFuelSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmployeeFuelSettingRepository extends JpaRepository<EmployeeFuelSetting, Long> {
    Optional<EmployeeFuelSetting> findByEmployeeId(Long employeeId);
}