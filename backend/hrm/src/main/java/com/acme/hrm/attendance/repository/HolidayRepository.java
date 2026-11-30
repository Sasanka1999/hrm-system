package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface HolidayRepository extends JpaRepository<Holiday, Long> {
    Optional<Holiday> findByHolidayDate(LocalDate date);
    List<Holiday> findByHolidayDateBetween(LocalDate start, LocalDate end);
}