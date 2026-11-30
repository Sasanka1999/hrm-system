package com.acme.hrm.fleet.web;

import com.acme.hrm.fleet.service.FuelAllowanceService;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Map;

@RestController
@RequestMapping("/api/fleet/allowance")
@RequiredArgsConstructor
public class FuelAllowanceController {

    private final FuelAllowanceService allowanceService;

    @GetMapping("/current")
    public Map<String, Object> getCurrentMonthAllowance() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) {
            throw new RuntimeException("Employee ID not found in token.");
        }

        YearMonth currentMonth = YearMonth.now();
        BigDecimal allowance = allowanceService.calculateMonthlyAllowance(employeeId, currentMonth);

        return Map.of(
                "month", currentMonth.toString(),
                "allowance", allowance
        );
    }
}