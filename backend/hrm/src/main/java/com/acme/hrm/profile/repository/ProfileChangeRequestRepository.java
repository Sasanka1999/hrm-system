package com.acme.hrm.profile.repository;

import com.acme.hrm.profile.domain.ProfileChangeRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProfileChangeRequestRepository extends JpaRepository<ProfileChangeRequest, Long> {
    List<ProfileChangeRequest> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
}