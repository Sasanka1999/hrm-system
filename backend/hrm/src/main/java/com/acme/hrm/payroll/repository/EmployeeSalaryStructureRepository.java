package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.EmployeeSalaryStructure;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmployeeSalaryStructureRepository extends JpaRepository<EmployeeSalaryStructure, Long> {

    Optional<EmployeeSalaryStructure> findByEmployeeId(Long employeeId);

    boolean existsByEmployeeId(Long employeeId);

    // 🆕 Hold කරපු අයව Filter කරගන්න අලුත් Methods
    List<EmployeeSalaryStructure> findBySalaryOnHoldTrue();
    List<EmployeeSalaryStructure> findBySalaryOnHoldFalse();
}