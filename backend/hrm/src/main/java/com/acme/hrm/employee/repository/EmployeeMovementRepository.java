package com.acme.hrm.employee.repository;

import com.acme.hrm.employee.domain.EmployeeMovement;
import com.acme.hrm.employee.domain.MovementStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface EmployeeMovementRepository extends JpaRepository<EmployeeMovement, Long> {

    // NOTE: BaseEntity field is `deleted` (boolean) with Lombok getter `isDeleted()`.
    // Spring Data JPA derived queries resolve JavaBean property = "deleted", so we use
    // `Deleted` in method names — NOT `IsDeleted` (which Spring Data treats as a literal
    // property named "isDeleted" and fails).

    List<EmployeeMovement> findByEmployeeIdAndDeletedFalseOrderByEffectiveDateDesc(Long employeeId);

    List<EmployeeMovement> findByStatusAndDeletedFalse(MovementStatus status);

    List<EmployeeMovement> findByStatusAndEffectiveDateLessThanEqualAndDeletedFalse(
            MovementStatus status, LocalDate date);

    List<EmployeeMovement> findByCompanyIdAndDeletedFalseOrderByCreatedAtDesc(Long companyId);

    long countByEmployeeIdAndStatusAndDeletedFalse(Long employeeId, MovementStatus status);
}