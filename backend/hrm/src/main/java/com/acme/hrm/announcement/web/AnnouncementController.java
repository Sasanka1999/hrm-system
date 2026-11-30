package com.acme.hrm.announcement.web;

import com.acme.hrm.announcement.dto.AnnouncementRequest;
import com.acme.hrm.announcement.dto.AnnouncementResponse;
import com.acme.hrm.announcement.service.AnnouncementService;
import jakarta.validation.Valid; // 🆕 Import
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/announcements")
@RequiredArgsConstructor
public class AnnouncementController {

    private final AnnouncementService announcementService;

    @PostMapping
    public AnnouncementResponse create(@Valid @RequestBody AnnouncementRequest request) { // 🆕 @Valid එකතු කළා
        return announcementService.create(request);
    }

    @GetMapping("/admin/all")
    public List<AnnouncementResponse> getAllForAdmin(@RequestParam(required = false) Long companyId) {
        return announcementService.getAllForAdmin(companyId);
    }

    @GetMapping("/my")
    public List<AnnouncementResponse> getMyAnnouncements() {
        return announcementService.getActiveForCurrentUser();
    }

    @GetMapping("/popups")
    public List<AnnouncementResponse> getPopups() {
        return announcementService.getPopupsForCurrentUser();
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        announcementService.delete(id);
    }
}