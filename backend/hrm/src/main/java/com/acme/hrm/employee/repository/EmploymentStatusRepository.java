package com.acme.hrm.employee.repository;

import com.acme.hrm.employee.domain.EmploymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface EmploymentStatusRepository extends JpaRepository<EmploymentStatus, Long> {
    Optional<EmploymentStatus> findByName(String name);
}