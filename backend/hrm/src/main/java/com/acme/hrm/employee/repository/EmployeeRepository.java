package com.acme.hrm.employee.repository;

import com.acme.hrm.employee.domain.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByEmpNo(String empNo);
    boolean existsByEmpNoAndCompanyId(String empNo, Long companyId);
}