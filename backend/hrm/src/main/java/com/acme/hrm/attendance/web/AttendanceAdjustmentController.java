package com.acme.hrm.attendance.web;

import com.acme.hrm.attendance.dto.AdjustmentRequestDto;
import com.acme.hrm.attendance.dto.AdjustmentResponse;
import com.acme.hrm.attendance.service.AttendanceAdjustmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance/adjustments")
@RequiredArgsConstructor
public class AttendanceAdjustmentController {

    private final AttendanceAdjustmentService adjustmentService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdjustmentResponse apply(@Valid @RequestBody AdjustmentRequestDto request) {
        return adjustmentService.applyAdjustment(request);
    }

    @GetMapping("/employee/{employeeId}")
    public List<AdjustmentResponse> getMyAdjustments(@PathVariable Long employeeId) {
        return adjustmentService.getMyAdjustments(employeeId);
    }

    @GetMapping("/my-approvals/{employeeId}")
    public List<AdjustmentResponse> getMyApprovals(@PathVariable Long employeeId) {
        return adjustmentService.getMyApprovals(employeeId);
    }

    @PutMapping("/{id}/approve")
    public AdjustmentResponse approve(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return adjustmentService.approveAdjustment(id, body.get("status"));
    }
}