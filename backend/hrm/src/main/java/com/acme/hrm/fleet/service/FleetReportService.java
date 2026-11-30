package com.acme.hrm.fleet.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.fleet.domain.EmployeeFuelSetting;
import com.acme.hrm.fleet.domain.VehicleTrip;
import com.acme.hrm.fleet.dto.FleetReportDto;
import com.acme.hrm.fleet.repository.EmployeeFuelSettingRepository;
import com.acme.hrm.fleet.repository.VehicleTripRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FleetReportService {

    private final VehicleTripRepository tripRepo;
    private final EmployeeFuelSettingRepository settingRepo;

    @Transactional(readOnly = true)
    public List<FleetReportDto> generateReport(LocalDate startDate, LocalDate endDate, Long companyId) {
        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(LocalTime.MAX);

        List<VehicleTrip> allTrips = tripRepo.findByStartTimeBetween(start, end);

        if (companyId != null) {
            allTrips = allTrips.stream()
                    .filter(t -> t.getEmployee().getCompany() != null && t.getEmployee().getCompany().getId().equals(companyId))
                    .toList();
        }

        Map<Employee, List<VehicleTrip>> groupedTrips = allTrips.stream()
                .collect(Collectors.groupingBy(VehicleTrip::getEmployee));

        List<FleetReportDto> report = new ArrayList<>();

        for (Map.Entry<Employee, List<VehicleTrip>> entry : groupedTrips.entrySet()) {
            Employee emp = entry.getKey();
            List<VehicleTrip> empTrips = entry.getValue();

            EmployeeFuelSetting setting = settingRepo.findByEmployeeId(emp.getId()).orElse(null);
            String fuelType = setting != null ? setting.getAllowanceType() : "NONE";

            BigDecimal officialKm = empTrips.stream()
                    .filter(t -> "COMPLETED".equals(t.getStatus()) && "APPROVED".equals(t.getApprovalStatus()))
                    .map(t -> t.getDistanceKm() != null ? t.getDistanceKm() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal personalKm = empTrips.stream()
                    .filter(t -> "COMPLETED".equals(t.getStatus()) && !"APPROVED".equals(t.getApprovalStatus()))
                    .map(t -> t.getDistanceKm() != null ? t.getDistanceKm() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal fuelQuota = BigDecimal.ZERO;
            BigDecimal usedLiters = BigDecimal.ZERO;
            BigDecimal remainingLiters = BigDecimal.ZERO;
            BigDecimal allowanceLkr = BigDecimal.ZERO;

            if (setting != null) {
                if ("LITERS".equals(fuelType)) {
                    fuelQuota = setting.getFuelQuotaLiters() != null ? setting.getFuelQuotaLiters() : BigDecimal.ZERO;
                    BigDecimal kmPerL = (setting.getKmPerLiter() != null && setting.getKmPerLiter().compareTo(BigDecimal.ZERO) > 0) ? setting.getKmPerLiter() : BigDecimal.ONE;
                    usedLiters = officialKm.divide(kmPerL, 2, RoundingMode.HALF_UP);
                    remainingLiters = fuelQuota.subtract(usedLiters);
                } else if ("DISTANCE".equals(fuelType)) {
                    BigDecimal rate = setting.getRatePerKm() != null ? setting.getRatePerKm() : BigDecimal.ZERO;
                    allowanceLkr = officialKm.multiply(rate);
                    BigDecimal maxLimit = setting.getMaxMonthlyLimit() != null ? setting.getMaxMonthlyLimit() : BigDecimal.ZERO;
                    if (maxLimit.compareTo(BigDecimal.ZERO) > 0 && allowanceLkr.compareTo(maxLimit) > 0) {
                        allowanceLkr = maxLimit;
                    }
                } else if ("FIXED".equals(fuelType)) {
                    allowanceLkr = setting.getFixedAmount() != null ? setting.getFixedAmount() : BigDecimal.ZERO;
                }
            }

            report.add(new FleetReportDto(
                    emp.getId(), emp.getEmpNo(), emp.getFirstName() + " " + emp.getLastName(),
                    setting != null && setting.getAssignedVehicleNo() != null ? setting.getAssignedVehicleNo() : "N/A",
                    fuelType, officialKm, personalKm, fuelQuota, usedLiters, remainingLiters, allowanceLkr
            ));
        }

        report.sort(Comparator.comparing(FleetReportDto::employeeName));
        return report;
    }
}