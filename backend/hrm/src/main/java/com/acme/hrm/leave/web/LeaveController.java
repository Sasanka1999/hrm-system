package com.acme.hrm.leave.web;

import com.acme.hrm.leave.dto.ApproveRejectDto;
import com.acme.hrm.leave.dto.LeaveBalanceResponse;
import com.acme.hrm.leave.dto.LeaveRequestDto;
import com.acme.hrm.leave.dto.LeaveResponse;
import com.acme.hrm.leave.service.LeaveService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leaves")
@RequiredArgsConstructor
public class LeaveController {

    private final LeaveService leaveService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveResponse applyLeave(@Valid @RequestBody LeaveRequestDto request) {
        return leaveService.applyLeave(request);
    }

    @GetMapping("/employee/{employeeId}")
    public List<LeaveResponse> getMyLeaves(@PathVariable Long employeeId) {
        return leaveService.getMyLeaves(employeeId);
    }

    @GetMapping("/balances/{employeeId}")
    public List<LeaveBalanceResponse> getBalances(
            @PathVariable Long employeeId,
            @RequestParam(required = false) Integer year) {
        return leaveService.getBalances(employeeId, year);
    }

    @GetMapping("/pending-covers/{employeeId}")
    public List<LeaveResponse> getPendingCovers(@PathVariable Long employeeId) {
        return leaveService.getPendingCovers(employeeId);
    }

    @GetMapping("/my-approvals/{employeeId}")
    public List<LeaveResponse> getMyApprovalRequests(@PathVariable Long employeeId) {
        return leaveService.getMyApprovalRequests(employeeId);
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'HR_EXECUTIVE')")
    @GetMapping("/admin/all")
    public List<LeaveResponse> getAllLeavesForAdmin() {
        return leaveService.getAllLeavesForAdmin();
    }

    @PutMapping("/{id}/cover-status")
    public LeaveResponse approveCover(@PathVariable Long id, @RequestBody ApproveRejectDto request) {
        return leaveService.approveCover(id, request);
    }

    @PutMapping("/{id}/reporting-approve")
    public LeaveResponse approveByReportingPerson(@PathVariable Long id, @RequestBody ApproveRejectDto request) {
        return leaveService.approveByReportingPerson(id, request);
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'HR_EXECUTIVE')")
    @PutMapping("/{id}/status")
    public LeaveResponse approveFinal(@PathVariable Long id, @RequestBody ApproveRejectDto request) {
        return leaveService.approveFinal(id, request);
    }

    @PutMapping("/{id}/cancel")
    public LeaveResponse cancelLeave(@PathVariable Long id) {
        return leaveService.cancelLeave(id);
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'HR_EXECUTIVE')")
    @PutMapping("/{id}/admin-cancel")
    public LeaveResponse adminCancelLeave(@PathVariable Long id) {
        return leaveService.adminCancelLeave(id);
    }
}