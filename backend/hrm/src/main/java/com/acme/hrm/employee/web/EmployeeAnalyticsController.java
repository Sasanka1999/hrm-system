package com.acme.hrm.employee.web;

import com.acme.hrm.employee.dto.EmployeeAnalyticsResponse;
import com.acme.hrm.employee.service.EmployeeAnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports/employee-analytics")
@RequiredArgsConstructor
public class EmployeeAnalyticsController {

    private final EmployeeAnalyticsService analyticsService;

    @GetMapping
    public EmployeeAnalyticsResponse getAnalytics() {
        return analyticsService.getAnalytics();
    }
}