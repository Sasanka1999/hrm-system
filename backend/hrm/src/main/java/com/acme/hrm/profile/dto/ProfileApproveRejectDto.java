package com.acme.hrm.profile.dto;

public record ProfileApproveRejectDto(
        String status,          // APPROVED or REJECTED
        String adminComment
) {}