package com.acme.hrm.fleet.web;

import com.acme.hrm.fleet.dto.FleetReportDto;
import com.acme.hrm.fleet.service.FleetReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/fleet/reports")
@RequiredArgsConstructor
public class FleetReportController {

    private final FleetReportService reportService;

    @GetMapping
    public List<FleetReportDto> getReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long companyId) {
        return reportService.generateReport(startDate, endDate, companyId);
    }
}