package com.acme.hrm.payroll.repository;
import com.acme.hrm.payroll.domain.EmployeeLoan;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface EmployeeLoanRepository extends JpaRepository<EmployeeLoan, Long> {
    List<EmployeeLoan> findByEmployeeIdOrderByStartDateDesc(Long employeeId);
    List<EmployeeLoan> findByEmployeeIdAndStatus(Long employeeId, String status);
}