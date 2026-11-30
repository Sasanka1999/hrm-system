package com.acme.hrm.fleet.dto;

public record VehicleTripRequest(
        Double startLat,
        Double startLng,
        String reason,
        String vehicleNo
) {}