package com.acme.hrm.employee.repository;

import com.acme.hrm.employee.domain.ProbationReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProbationReviewRepository extends JpaRepository<ProbationReview, Long> {
    List<ProbationReview> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
    Optional<ProbationReview> findByEmployeeIdAndStatus(Long employeeId, String status);
    List<ProbationReview> findByReviewerIdAndStatus(Long reviewerId, String status);
}