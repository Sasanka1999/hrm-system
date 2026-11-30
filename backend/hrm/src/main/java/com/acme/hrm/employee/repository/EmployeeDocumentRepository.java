package com.acme.hrm.employee.repository;

import com.acme.hrm.employee.domain.EmployeeDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EmployeeDocumentRepository extends JpaRepository<EmployeeDocument, Long> {

    List<EmployeeDocument> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);

    List<EmployeeDocument> findByEmployeeIdAndDocumentTypeOrderByCreatedAtDesc(
            Long employeeId, String documentType);
}