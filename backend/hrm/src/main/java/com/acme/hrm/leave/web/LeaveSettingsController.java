package com.acme.hrm.leave.web;

import com.acme.hrm.leave.dto.LeaveSettingsRequest;
import com.acme.hrm.leave.dto.LeaveSettingsResponse;
import com.acme.hrm.leave.service.LeaveSettingsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leave-settings")
@RequiredArgsConstructor
public class LeaveSettingsController {

    private final LeaveSettingsService leaveSettingsService;

    @GetMapping("/{companyId}")
    public LeaveSettingsResponse getSettings(@PathVariable Long companyId) {
        return leaveSettingsService.getSettings(companyId);
    }

    @PostMapping
    public LeaveSettingsResponse saveSettings(@RequestBody LeaveSettingsRequest request) {
        return leaveSettingsService.saveSettings(request);
    }
}