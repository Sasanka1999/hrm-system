package com.acme.hrm.organization.repository;

import com.acme.hrm.organization.domain.Grade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GradeRepository extends JpaRepository<Grade, Long> {
    List<Grade> findByCompanyId(Long companyId);
}
