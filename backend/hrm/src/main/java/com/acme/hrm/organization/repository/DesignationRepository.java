package com.acme.hrm.organization.repository;

import com.acme.hrm.organization.domain.Designation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DesignationRepository extends JpaRepository<Designation, Long> {
    List<Designation> findByCompanyId(Long companyId);
}