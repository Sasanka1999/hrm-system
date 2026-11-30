package com.acme.hrm.announcement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record AnnouncementRequest(
        @NotNull Long companyId,
        @NotBlank String title,
        @NotBlank String content,
        String documentUrl,
        @NotBlank String priority,
        Long targetBranchId,
        Long targetDepartmentId,
        @NotNull LocalDate expiryDate,
        boolean isPopup
) {}