package com.acme.hrm.announcement.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record AnnouncementResponse(
        Long id,
        String title,
        String content,
        String documentUrl,
        String priority,
        Long targetBranchId,
        String targetBranchName,
        Long targetDepartmentId,
        String targetDepartmentName,
        LocalDate expiryDate,
        boolean isPopup,
        LocalDateTime createdAt
) {}