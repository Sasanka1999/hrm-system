package com.acme.hrm.fleet.dto;

import java.math.BigDecimal;

public record FleetReportDto(
        Long employeeId,
        String empNo,
        String employeeName,
        String vehicleNo,
        String fuelType,
        BigDecimal officialKm,
        BigDecimal personalKm,
        BigDecimal fuelQuota,
        BigDecimal usedLiters,
        BigDecimal remainingLiters,
        BigDecimal allowanceLkr
) {}