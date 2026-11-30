package com.acme.hrm.fleet.repository;

import com.acme.hrm.fleet.domain.FuelPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FuelPriceRepository extends JpaRepository<FuelPrice, Long> {

    Optional<FuelPrice> findTopByFuelTypeOrderByEffectiveDateDesc(String fuelType);

    // 🆕 IsDeleted වෙනුවට Deleted ලෙස වෙනස් කළා
    Optional<FuelPrice> findFirstByFuelTypeAndEffectiveDateLessThanEqualAndDeletedFalseOrderByEffectiveDateDesc(
            String fuelType, LocalDate date);

    // 🆕 මෙතනත් IsDeleted වෙනුවට Deleted ලෙස වෙනස් කළා
    List<FuelPrice> findByDeletedFalseOrderByEffectiveDateDesc();
}