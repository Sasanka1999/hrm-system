package com.acme.hrm.fleet.service;

import com.acme.hrm.fleet.domain.FuelPrice;
import com.acme.hrm.fleet.repository.FuelPriceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FuelPriceService {

    private final FuelPriceRepository fuelPriceRepo;

    @Transactional
    public FuelPrice addPrice(FuelPrice price) {
        return fuelPriceRepo.save(price);
    }

    @Transactional(readOnly = true)
    public List<FuelPrice> getAllPrices() {
        // 🆕 IsDeleted වෙනුවට Deleted ලෙස වෙනස් කළා
        return fuelPriceRepo.findByDeletedFalseOrderByEffectiveDateDesc();
    }

    // 🆕 අද දිනට අදාළ මිල ගණන ගන්නා Method එක
    @Transactional(readOnly = true)
    public BigDecimal getCurrentPrice(String fuelType) {
        return fuelPriceRepo.findFirstByFuelTypeAndEffectiveDateLessThanEqualAndDeletedFalseOrderByEffectiveDateDesc(
                fuelType, LocalDate.now()
        ).map(FuelPrice::getPricePerLiter).orElse(BigDecimal.ZERO);
    }
}