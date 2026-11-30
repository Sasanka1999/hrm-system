package com.acme.hrm.fleet.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VehicleTripResponse(
        Long id,
        Long employeeId,
        String employeeName,
        String employeeNo,
        Double startLat, Double startLng,
        Double endLat, Double endLng,
        BigDecimal distanceKm,
        String reason,
        String status,
        String approvalStatus, // 🆕 PENDING, APPROVED, REJECTED
        String tripType,       // 🆕 OFFICIAL, PERSONAL
        String vehicleNo,      // 🆕
        LocalDateTime startTime,
        LocalDateTime endTime,
        String approvedByName
) {}