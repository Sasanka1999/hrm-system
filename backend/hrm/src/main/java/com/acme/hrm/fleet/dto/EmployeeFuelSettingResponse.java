package com.acme.hrm.fleet.dto;

import java.math.BigDecimal;

public record EmployeeFuelSettingResponse(
        Long id,
        Long employeeId,
        String allowanceType,
        BigDecimal fixedAmount,
        BigDecimal ratePerKm,
        BigDecimal maxMonthlyLimit,
        BigDecimal fuelQuotaLiters,
        BigDecimal kmPerLiter,
        String vehicleType,
        String assignedVehicleNo,
        Integer paymentDay // 🆕
) {}