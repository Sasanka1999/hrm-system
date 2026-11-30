package com.acme.hrm.profile.web;

import com.acme.hrm.employee.dto.EmployeeResponse;
import com.acme.hrm.profile.dto.ChangeRequestDto;
import com.acme.hrm.profile.dto.ChangeRequestResponse;
import com.acme.hrm.profile.dto.ProfileApproveRejectDto;
import com.acme.hrm.profile.dto.ProfileSelfUpdateDto;
import com.acme.hrm.profile.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/me")
    public EmployeeResponse getMyProfile() {
        return profileService.getMyProfile();
    }

    @PutMapping("/me")
    public EmployeeResponse updateMyProfile(@RequestBody ProfileSelfUpdateDto dto) {
        return profileService.updateMyProfile(dto);
    }

    @PostMapping("/change-requests")
    public ChangeRequestResponse submitChangeRequest(@RequestBody ChangeRequestDto dto) throws Exception {
        return profileService.submitChangeRequest(dto);
    }

    @GetMapping("/my-change-requests")
    public List<ChangeRequestResponse> getMyChangeRequests() {
        return profileService.getMyChangeRequests();
    }

    @GetMapping("/pending-approvals")
    public List<ChangeRequestResponse> getPendingApprovals() {
        return profileService.getPendingApprovals();
    }

    @PutMapping("/change-requests/{id}/approve")
    public ChangeRequestResponse approveOrReject(@PathVariable Long id,
                                                 @RequestBody ProfileApproveRejectDto dto) {
        return profileService.approveOrReject(id, dto);
    }
}