package com.acme.hrm.fleet.web;

import com.acme.hrm.fleet.dto.VehicleTripResponse;
import com.acme.hrm.fleet.service.VehicleTripService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/fleet/monitoring")
@RequiredArgsConstructor
public class FleetMonitoringController {

    private final VehicleTripService tripService;

    @GetMapping("/all-trips")
    public List<VehicleTripResponse> getAllTripsForMonitoring() {
        return tripService.getAllTrips();
    }
}