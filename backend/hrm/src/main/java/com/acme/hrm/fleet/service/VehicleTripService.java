package com.acme.hrm.fleet.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeReportingPerson;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.fleet.domain.EmployeeFuelSetting;
import com.acme.hrm.fleet.domain.VehicleTrip;
import com.acme.hrm.fleet.dto.VehicleTripEndRequest;
import com.acme.hrm.fleet.dto.VehicleTripRequest;
import com.acme.hrm.fleet.dto.VehicleTripResponse;
import com.acme.hrm.fleet.repository.EmployeeFuelSettingRepository;
import com.acme.hrm.fleet.repository.VehicleTripRepository;
import com.acme.hrm.security.domain.AppUserPrincipal;
import com.acme.hrm.security.domain.User;
import com.acme.hrm.security.repository.UserRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VehicleTripService {

    private final VehicleTripRepository tripRepo;
    private final EmployeeRepository employeeRepo;
    private final EmployeeFuelSettingRepository fuelSettingRepo;
    private final UserRepository userRepo;
    private final RestClient orsRestClient;

    @Transactional
    public VehicleTripResponse startTrip(VehicleTripRequest req) {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) throw new RuntimeException("Only employees can start a trip.");

        Employee employee = employeeRepo.findById(employeeId).orElseThrow();
        EmployeeFuelSetting settings = fuelSettingRepo.findByEmployeeId(employeeId).orElse(null);

        String vehicleNo = req.vehicleNo();
        if (settings != null && "OFFICE".equals(settings.getVehicleType()) && settings.getAssignedVehicleNo() != null) {
            vehicleNo = settings.getAssignedVehicleNo();
        }

        VehicleTrip trip = VehicleTrip.builder()
                .employee(employee)
                .startLat(req.startLat())
                .startLng(req.startLng())
                .reason(req.reason())
                .vehicleNo(vehicleNo)
                .status("ONGOING")
                .approvalStatus("PENDING")
                .tripType("PERSONAL")
                .startTime(LocalDateTime.now())
                .build();

        return mapToResponse(tripRepo.save(trip));
    }

    @Transactional
    public VehicleTripResponse endTrip(VehicleTripEndRequest req) {
        VehicleTrip trip = tripRepo.findById(req.tripId())
                .orElseThrow(() -> new RuntimeException("Trip not found"));

        if (!"ONGOING".equals(trip.getStatus())) {
            throw new RuntimeException("Trip is already completed.");
        }

        trip.setEndLat(req.endLat());
        trip.setEndLng(req.endLng());
        trip.setEndTime(LocalDateTime.now());
        trip.setStatus("COMPLETED");

        double distance = calculateRoadDistance(
                trip.getStartLat(), trip.getStartLng(),
                req.endLat(), req.endLng()
        );
        trip.setDistanceKm(BigDecimal.valueOf(distance).setScale(2, RoundingMode.HALF_UP));

        return mapToResponse(tripRepo.save(trip));
    }

    @Transactional
    public VehicleTripResponse approveOrRejectTrip(Long tripId, String status) {
        VehicleTrip trip = tripRepo.findById(tripId).orElseThrow(() -> new RuntimeException("Trip not found"));

        AppUserPrincipal currentUser = SecurityUtils.getCurrentUser();
        Long supervisorId = currentUser != null ? currentUser.getEmployeeId() : null;

        trip.setApprovalStatus(status);
        trip.setTripType("APPROVED".equals(status) ? "OFFICIAL" : "PERSONAL");

        if (supervisorId != null) {
            Employee supervisor = employeeRepo.findById(supervisorId).orElse(null);
            if (supervisor != null) {
                trip.setApprovedBy(supervisor);
            }
        }

        trip.setApprovedAt(LocalDateTime.now());

        return mapToResponse(tripRepo.save(trip));
    }

    // 🆕 Supervisor ට අදාළ ට්‍රිප්ස් විතරක් ගන්න (Reporting Person ලොජික් එක)
    @Transactional(readOnly = true)
    public List<VehicleTripResponse> getPendingApprovalsForSupervisor(Long supervisorId) {
        // 1. ලොග් වෙලා ඉන්න කෙනාගේ යටතේ ඉන්න අයව හොයාගන්න
        // (ඔබේ EmployeeReportingPerson එකේ reportingPerson = supervisorId වෙන අය)
        List<EmployeeReportingPerson> subordinates = employeeRepo.findAll().stream()
                .flatMap(e -> e.getReportingPersons().stream())
                .filter(rp -> rp.getReportingPerson().getId().equals(supervisorId))
                .toList();

        // 2. ඒ අයගේ ID ටික අරගන්න
        Set<Long> subordinateIds = subordinates.stream()
                .map(rp -> rp.getEmployee().getId())
                .collect(Collectors.toSet());

        // 3. ඒ අයගේ PENDING සහ COMPLETED ට්‍රිප්ස් විතරක් ෆිල්ටර් කරන්න
        // (Supervisor ට තමන්ගේම ට්‍රිප්ස් එන්නේ නැති වෙන්න)
        return tripRepo.findAll().stream()
                .filter(t -> "PENDING".equals(t.getApprovalStatus()) && "COMPLETED".equals(t.getStatus()))
                .filter(t -> subordinateIds.contains(t.getEmployee().getId())) // 🆕 අදාළ අයගේ විතරක්
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<VehicleTripResponse> getMyTrips() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        return tripRepo.findByEmployeeIdOrderByStartTimeDesc(employeeId)
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<VehicleTripResponse> getAllTrips() {
        return tripRepo.findAll().stream().map(this::mapToResponse).toList();
    }

    @SuppressWarnings("unchecked")
    private double calculateRoadDistance(double lat1, double lon1, double lat2, double lon2) {
        try {
            Map<String, Object> body = Map.of(
                    "locations", List.of(List.of(lon1, lat1), List.of(lon2, lat2)),
                    "metrics", List.of("distance"),
                    "units", "km"
            );
            Map<String, Object> response = orsRestClient.post()
                    .uri("/openrouteservice/v2/matrix/driving-car")
                    .body(body).retrieve().body(Map.class);

            if (response == null || response.get("distances") == null) throw new RuntimeException("Invalid ORS response");
            List<List<Double>> distances = (List<List<Double>>) response.get("distances");
            return distances.get(0).get(1);
        } catch (Exception e) {
            System.err.println("ORS API failed, falling back to Haversine: " + e.getMessage());
            return haversineDistance(lat1, lon1, lat2, lon2);
        }
    }

    private double haversineDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }

    private VehicleTripResponse mapToResponse(VehicleTrip t) {
        String approvedByName = null;
        if (t.getApprovedBy() != null) {
            approvedByName = t.getApprovedBy().getFirstName() + " " + t.getApprovedBy().getLastName();
        } else if (t.getApprovedAt() != null) {
            approvedByName = "Admin";
        }

        return new VehicleTripResponse(
                t.getId(), t.getEmployee().getId(),
                t.getEmployee().getFirstName() + " " + t.getEmployee().getLastName(),
                t.getEmployee().getEmpNo(),
                t.getStartLat(), t.getStartLng(), t.getEndLat(), t.getEndLng(),
                t.getDistanceKm(), t.getReason(), t.getStatus(),
                t.getApprovalStatus(), t.getTripType(), t.getVehicleNo(),
                t.getStartTime(), t.getEndTime(),
                approvedByName
        );
    }
}