package com.acme.hrm.organization.repository;

import com.acme.hrm.organization.domain.Shift;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ShiftRepository extends JpaRepository<Shift, Long> {

    // 🆕 IsDeletedFalse වෙනුවට DeletedFalse දැම්මා
    List<Shift> findByCompanyIdAndDeletedFalseOrderByNameAsc(Long companyId);

    Optional<Shift> findByCompanyIdAndCodeAndDeletedFalse(Long companyId, String code);

    boolean existsByCompanyIdAndCodeAndDeletedFalse(Long companyId, String code);
}