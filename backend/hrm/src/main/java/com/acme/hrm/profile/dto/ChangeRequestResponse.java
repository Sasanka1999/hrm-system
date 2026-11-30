package com.acme.hrm.profile.dto;

import java.time.LocalDateTime;

public record ChangeRequestResponse(
        Long id,
        String employeeName,
        String empNo,
        String changeType,
        String requestData,
        String status,
        String currentApproverName,
        String adminComment,
        LocalDateTime requestedAt
) {}