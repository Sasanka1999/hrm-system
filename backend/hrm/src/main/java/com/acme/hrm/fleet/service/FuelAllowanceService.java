package com.acme.hrm.fleet.service;

import com.acme.hrm.fleet.domain.EmployeeFuelSetting;
import com.acme.hrm.fleet.domain.FuelPrice;
import com.acme.hrm.fleet.domain.VehicleTrip;
import com.acme.hrm.fleet.repository.EmployeeFuelSettingRepository;
import com.acme.hrm.fleet.repository.FuelPriceRepository;
import com.acme.hrm.fleet.repository.VehicleTripRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FuelAllowanceService {

    private final EmployeeFuelSettingRepository settingRepo;
    private final VehicleTripRepository tripRepo;
    private final FuelPriceRepository fuelPriceRepo;

    // පරණ Method එක (Fleet Management එකට අවශ්‍ය නිසා තියන්න)
    public BigDecimal calculateMonthlyAllowance(Long employeeId, YearMonth month) {
        return calculateAllowanceForPeriod(employeeId, month.atDay(1), month.atEndOfMonth());
    }

    // 🆕 අලුත් Method එක (Payroll එකට දවස් අනුව ගණන් හදන්න)
    public BigDecimal calculateAllowanceForPeriod(Long employeeId, LocalDate startDate, LocalDate endDate) {
        EmployeeFuelSetting setting = settingRepo.findByEmployeeId(employeeId).orElse(null);

        if (setting == null) return BigDecimal.ZERO;

        if ("FIXED".equals(setting.getAllowanceType())) {
            return setting.getFixedAmount();
        }

        if ("LITERS".equals(setting.getAllowanceType())) {
            FuelPrice price = fuelPriceRepo.findTopByFuelTypeOrderByEffectiveDateDesc("PETROL").orElse(null);
            if (price == null) return BigDecimal.ZERO;
            return setting.getFuelQuotaLiters().multiply(price.getPricePerLiter()).setScale(2, RoundingMode.HALF_UP);
        }

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(23, 59, 59);

        List<VehicleTrip> trips = tripRepo.findByEmployeeIdAndStartTimeBetween(employeeId, start, end);

        BigDecimal totalKm = trips.stream()
                .filter(t -> "COMPLETED".equals(t.getStatus()) && "APPROVED".equals(t.getApprovalStatus()))
                .map(VehicleTrip::getDistanceKm)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal allowance = totalKm.multiply(setting.getRatePerKm());

        if (setting.getMaxMonthlyLimit().compareTo(BigDecimal.ZERO) > 0
                && allowance.compareTo(setting.getMaxMonthlyLimit()) > 0) {
            allowance = setting.getMaxMonthlyLimit();
        }

        return allowance;
    }
}