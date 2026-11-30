package com.acme.hrm.fleet.web;

import com.acme.hrm.fleet.dto.VehicleTripEndRequest;
import com.acme.hrm.fleet.dto.VehicleTripRequest;
import com.acme.hrm.fleet.dto.VehicleTripResponse;
import com.acme.hrm.fleet.service.VehicleTripService;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fleet/trips")
@RequiredArgsConstructor
public class VehicleTripController {

    private final VehicleTripService tripService;

    @PostMapping("/start")
    public VehicleTripResponse startTrip(@RequestBody VehicleTripRequest req) {
        return tripService.startTrip(req);
    }

    @PostMapping("/end")
    public VehicleTripResponse endTrip(@RequestBody VehicleTripEndRequest req) {
        return tripService.endTrip(req);
    }

    @GetMapping("/my-trips")
    public List<VehicleTripResponse> getMyTrips() {
        return tripService.getMyTrips();
    }

    @GetMapping("/all")
    public List<VehicleTripResponse> getAllTrips() {
        return tripService.getAllTrips();
    }

    @GetMapping("/pending-approvals")
    public List<VehicleTripResponse> getPendingApprovals() {
        Long supervisorId = SecurityUtils.getCurrentUser().getEmployeeId();
        return tripService.getPendingApprovalsForSupervisor(supervisorId);
    }

    @PutMapping("/{id}/approve")
    public VehicleTripResponse approveTrip(@PathVariable Long id, @RequestParam String status) {
        return tripService.approveOrRejectTrip(id, status);
    }
}