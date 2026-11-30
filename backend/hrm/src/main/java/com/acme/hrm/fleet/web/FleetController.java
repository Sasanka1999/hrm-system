package com.acme.hrm.fleet.web;

import com.acme.hrm.fleet.domain.CompanyFleetSettings;
import com.acme.hrm.fleet.dto.CompanyFleetSettingsRequest;
import com.acme.hrm.fleet.dto.CompanyFleetSettingsResponse;
import com.acme.hrm.fleet.dto.EmployeeFuelSettingRequest;
import com.acme.hrm.fleet.dto.EmployeeFuelSettingResponse;
import com.acme.hrm.fleet.service.FleetSettingsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/fleet/settings")
@RequiredArgsConstructor
public class FleetController {

    private final FleetSettingsService settingsService;

//    @PostMapping("/company/{companyId}")
//    public ResponseEntity<CompanyFleetSettings> updateCompanySettings(@PathVariable Long companyId, @RequestBody CompanyFleetSettingsRequest req) {
//        return ResponseEntity.ok(settingsService.updateCompanySettings(companyId, req));
//    }

    @PostMapping("/employee/{employeeId}")
    public ResponseEntity<EmployeeFuelSettingResponse> updateEmployeeSetting(@PathVariable Long employeeId, @RequestBody EmployeeFuelSettingRequest req) {
        return ResponseEntity.ok(settingsService.updateEmployeeSetting(employeeId, req));
    }

    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<EmployeeFuelSettingResponse> getEmployeeSetting(@PathVariable Long employeeId) {
        return ResponseEntity.ok(settingsService.getEmployeeSetting(employeeId));
    }

    @PostMapping("/company/{companyId}")
    public ResponseEntity<CompanyFleetSettingsResponse> updateCompanySettings(@PathVariable Long companyId, @RequestBody CompanyFleetSettingsRequest req) {
        // මෙතනදී Service එකේ update එකෙන් පස්සේ අලුත් Response DTO එකක් ගන්න හදමු
        settingsService.updateCompanySettings(companyId, req);
        return ResponseEntity.ok(settingsService.getCompanySettings(companyId));
    }
}