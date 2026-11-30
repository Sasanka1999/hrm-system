package com.acme.hrm.organization.web;

import com.acme.hrm.organization.dto.CompanyHrSettingsRequest;
import com.acme.hrm.organization.dto.CompanyHrSettingsResponse;
import com.acme.hrm.organization.service.CompanyHrSettingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/organization/hr-settings")
@RequiredArgsConstructor
public class CompanyHrSettingsController {

    private final CompanyHrSettingsService settingsService;

    @GetMapping("/{companyId}")
    @PreAuthorize("hasAuthority('ORG_COMPANY') or hasAuthority('SUPER_ADMIN') or hasAuthority('ADMIN')")
    public ResponseEntity<CompanyHrSettingsResponse> getSettings(@PathVariable Long companyId) {
        return ResponseEntity.ok(settingsService.getSettings(companyId));
    }

    @PutMapping("/{companyId}")
    @PreAuthorize("hasAuthority('ORG_COMPANY') or hasAuthority('SUPER_ADMIN') or hasAuthority('ADMIN')")
    public ResponseEntity<CompanyHrSettingsResponse> updateSettings(
            @PathVariable Long companyId,
            @Valid @RequestBody CompanyHrSettingsRequest request) {
        return ResponseEntity.ok(settingsService.updateSettings(companyId, request));
    }
}