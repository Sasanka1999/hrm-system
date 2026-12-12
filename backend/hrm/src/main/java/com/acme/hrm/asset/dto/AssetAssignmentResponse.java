package com.acme.hrm.asset.dto;

import java.time.LocalDate;

public record AssetAssignmentResponse(
        Long id,
        Long assetId,
        String assetName,
        String serialNumber,
        Long employeeId,
        String employeeName,
        LocalDate assignedDate,
        LocalDate returnedDate,
        String status,
        Integer quantityTaken, // ðŸ†•
        String notes,
        String returnCondition,
        String returnRemarks,
        Long transferredToEmployeeId,
        String transferredToEmployeeName,
        LocalDate transferredDate
) {}
