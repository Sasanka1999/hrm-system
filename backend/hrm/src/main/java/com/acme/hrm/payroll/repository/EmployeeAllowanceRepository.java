package com.acme.hrm.payroll.repository;

import com.acme.hrm.payroll.domain.EmployeeAllowance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface EmployeeAllowanceRepository extends JpaRepository<EmployeeAllowance, Long> {

    List<EmployeeAllowance> findByEmployeeIdAndDeletedFalse(Long employeeId);

    // 🆕 isDeleted වෙනුවට deleted දැම්මා
    @Query("SELECT DISTINCT a.allowanceName FROM EmployeeAllowance a WHERE a.deleted = false")
    List<String> findDistinctAllowanceNames();
}