package com.acme.hrm.employee.service;

import com.acme.hrm.common.service.AuditLogService;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeType;
import com.acme.hrm.employee.domain.EmploymentStatus;
import com.acme.hrm.employee.domain.ProbationReview;
import com.acme.hrm.employee.dto.ProbationReviewRequest;
import com.acme.hrm.employee.dto.ProbationReviewResponse;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.employee.repository.EmployeeTypeRepository;
import com.acme.hrm.employee.repository.EmploymentStatusRepository;
import com.acme.hrm.employee.repository.ProbationReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProbationService {

    private final EmployeeRepository employeeRepository;
    private final ProbationReviewRepository reviewRepository;
    private final EmploymentStatusRepository statusRepository;
    private final EmployeeTypeRepository typeRepository;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public List<ProbationReviewResponse> getPendingReviewsForReviewer(Long reviewerId) {
        return reviewRepository.findByReviewerIdAndStatus(reviewerId, "PENDING")
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional
    public ProbationReviewResponse submitReview(ProbationReviewRequest request) {
        Employee employee = employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        Employee reviewer = employeeRepository.findById(request.reviewerId())
                .orElseThrow(() -> new RuntimeException("Reviewer not found"));

        ProbationReview review = ProbationReview.builder()
                .employee(employee)
                .reviewer(reviewer)
                .reviewDate(LocalDate.now())
                .status(request.status())
                .extensionMonths(request.extensionMonths())
                .comments(request.comments())
                .build();

        if ("CONFIRMED".equalsIgnoreCase(request.status())) {
            EmploymentStatus confirmedStatus = statusRepository.findByName("Confirmed")
                    .orElseThrow(() -> new RuntimeException("Employment Status 'Confirmed' not found"));
            EmployeeType permanentType = typeRepository.findByName("Permanent")
                    .orElseThrow(() -> new RuntimeException("Employee Type 'Permanent' not found"));

            employee.setEmploymentStatus(confirmedStatus);
            employee.setEmployeeType(permanentType);
            employee.setProbationEndDate(null);
            employeeRepository.save(employee);

        } else if ("EXTENDED".equalsIgnoreCase(request.status())) {
            if (request.extensionMonths() == null || request.extensionMonths() <= 0) {
                throw new RuntimeException("Extension months must be provided for an extension.");
            }
            if (employee.getProbationEndDate() != null) {
                employee.setProbationEndDate(employee.getProbationEndDate().plusMonths(request.extensionMonths()));
            } else {
                employee.setProbationEndDate(LocalDate.now().plusMonths(request.extensionMonths()));
            }
            employee.setProbationExtended(true);
            employeeRepository.save(employee);

        } else if ("TERMINATED".equalsIgnoreCase(request.status())) {
            EmploymentStatus terminatedStatus = statusRepository.findByName("Terminated")
                    .orElseThrow(() -> new RuntimeException("Employment Status 'Terminated' not found"));
            employee.setEmploymentStatus(terminatedStatus);
            employee.setActive(false);
            employeeRepository.save(employee);
        }

        ProbationReview saved = reviewRepository.save(review);

        auditLogService.log("PROBATION_REVIEW", "Employee", employee.getId(),
                "Status: " + employee.getEmploymentStatus().getName(),
                "Probation review completed. Action: " + request.status());

        return mapToResponse(saved);
    }

    private ProbationReviewResponse mapToResponse(ProbationReview r) {
        return new ProbationReviewResponse(
                r.getId(),
                r.getEmployee().getId(),
                r.getEmployee().getFirstName() + " " + r.getEmployee().getLastName(),
                r.getEmployee().getEmpNo(),
                r.getReviewer().getId(),
                r.getReviewer().getFirstName() + " " + r.getReviewer().getLastName(),
                r.getReviewDate(),
                r.getStatus(),
                r.getExtensionMonths(),
                r.getComments(),
                r.getCreatedAt()
        );
    }
}