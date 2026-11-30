package com.acme.hrm.organization.repository;

import com.acme.hrm.organization.domain.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CompanyRepository extends JpaRepository<Company, Long> {
    Optional<Company> findByName(String name);
    boolean existsByCode(String code);

    // අලුතින් එකතු කළ කොටස (Parent Company එකක් යටතේ තියෙන ඒවා ගන්න)
    List<Company> findByParentCompanyId(Long parentId);
}