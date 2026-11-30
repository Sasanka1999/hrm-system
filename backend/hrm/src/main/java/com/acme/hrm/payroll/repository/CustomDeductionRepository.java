package com.acme.hrm.payroll.repository;
import com.acme.hrm.payroll.domain.CustomDeduction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface CustomDeductionRepository extends JpaRepository<CustomDeduction, Long> {
    List<CustomDeduction> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
    List<CustomDeduction> findByEmployeeIdAndTargetMonthAndTargetYearAndStatus(
            Long employeeId, Integer month, Integer year, String status);
}