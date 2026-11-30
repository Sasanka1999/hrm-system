package com.acme.hrm.fleet.dto;

import jakarta.validation.constraints.NotNull;

public record VehicleTripEndRequest(
        @NotNull Long tripId,
        @NotNull Double endLat,
        @NotNull Double endLng
) {}