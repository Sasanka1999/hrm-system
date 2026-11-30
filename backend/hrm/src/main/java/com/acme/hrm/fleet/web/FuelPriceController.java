package com.acme.hrm.fleet.web;

import com.acme.hrm.fleet.domain.FuelPrice;
import com.acme.hrm.fleet.service.FuelPriceService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fleet/fuel-prices")
@RequiredArgsConstructor
public class FuelPriceController {

    private final FuelPriceService fuelPriceService;

    @GetMapping
    public List<FuelPrice> getAll() {
        return fuelPriceService.getAllPrices();
    }

    @PostMapping
    public FuelPrice add(@RequestBody FuelPrice price) {
        return fuelPriceService.addPrice(price);
    }
}