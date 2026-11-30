package com.acme.hrm.fleet.web;

import com.acme.hrm.fleet.dto.MeterReadingRequest;
import com.acme.hrm.fleet.dto.MeterReadingResponse;
import com.acme.hrm.fleet.service.MeterReadingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fleet/meter")
@RequiredArgsConstructor
public class MeterReadingController {

    private final MeterReadingService meterService;

    @PostMapping
    public ResponseEntity<String> saveReading(@RequestBody MeterReadingRequest req) {
        meterService.saveReading(req);
        return ResponseEntity.ok("Meter reading saved successfully.");
    }

    @GetMapping("/all")
    public List<MeterReadingResponse> getAll() {
        return meterService.getAllReadings();
    }
}