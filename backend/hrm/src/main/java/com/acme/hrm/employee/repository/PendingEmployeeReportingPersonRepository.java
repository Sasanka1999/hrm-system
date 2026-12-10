package com.acme.hrm.employee.repository;

import com.acme.hrm.employee.domain.PendingEmployeeReportingPerson;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PendingEmployeeReportingPersonRepository
        extends JpaRepository<PendingEmployeeReportingPerson, Long> {

    List<PendingEmployeeReportingPerson> findByReportingEmpNoIgnoreCase(String empNo);
}