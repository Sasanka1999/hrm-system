package com.acme.hrm.dashboard.dto;

import java.time.LocalDate;
import java.util.List;

public record DashboardResponse(
        String companyName, // 🆕 Company Name එක මෙතනින් එවනවා
        String companyLogoUrl,
        int totalEmployees,
        int presentToday,
        int onLeaveToday,
        int pendingApprovalsCount,
        List<Celebration> birthdays,
        List<Celebration> anniversaries,
        List<PendingApproval> pendingApprovals,
        List<ExpiringDoc> expiringDocuments
) {
    public record Celebration(
            Long employeeId,
            String name,
            String empNo,
            LocalDate date,
            String type, // BIRTHDAY or ANNIVERSARY
            int years // Only for anniversaries
    ) {}

    public record PendingApproval(
            Long id,
            String type, // LEAVE or OVERTIME
            String employeeName,
            String empNo,
            String details,
            LocalDate date
    ) {}

    public record ExpiringDoc(
            Long id,
            String employeeName,
            String docName,
            String docType,
            LocalDate expiryDate,
            long daysLeft
    ) {}
}