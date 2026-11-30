package com.acme.hrm.fleet.repository;

import com.acme.hrm.fleet.domain.MeterReading;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface MeterReadingRepository extends JpaRepository<MeterReading, Long> {
    Optional<MeterReading> findByEmployeeIdAndReadingDate(Long employeeId, LocalDate readingDate);
    List<MeterReading> findByEmployeeIdOrderByReadingDateDesc(Long employeeId);
    Optional<MeterReading> findByEmployeeIdAndReadingDateAndReadingType(Long employeeId, LocalDate readingDate, String readingType);
}