package com.acme.hrm.leave.dto;

public record ApproveRejectDto(
        String status, // APPROVED or REJECTED
        String adminComment
) {}