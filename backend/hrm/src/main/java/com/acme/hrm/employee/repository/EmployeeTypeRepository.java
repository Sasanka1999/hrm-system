package com.acme.hrm.employee.repository;

import com.acme.hrm.employee.domain.EmployeeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface EmployeeTypeRepository extends JpaRepository<EmployeeType, Long> {
    Optional<EmployeeType> findByName(String name);
}