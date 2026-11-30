package com.acme.hrm.employee.web;

import com.acme.hrm.employee.dto.ProbationReviewRequest;
import com.acme.hrm.employee.dto.ProbationReviewResponse;
import com.acme.hrm.employee.service.ProbationService;
import com.acme.hrm.security.service.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees/probation")
@RequiredArgsConstructor
public class ProbationController {

    private final ProbationService probationService;

    @GetMapping("/my-approvals")
    public ResponseEntity<List<ProbationReviewResponse>> getMyApprovals() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) {
            return ResponseEntity.ok(List.of());
        }
        return ResponseEntity.ok(probationService.getPendingReviewsForReviewer(employeeId));
    }

    @PostMapping("/review")
    public ResponseEntity<ProbationReviewResponse> submitReview(@Valid @RequestBody ProbationReviewRequest request) {
        return ResponseEntity.ok(probationService.submitReview(request));
    }
}