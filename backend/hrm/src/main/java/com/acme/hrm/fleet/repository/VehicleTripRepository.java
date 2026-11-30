package com.acme.hrm.fleet.repository;

import com.acme.hrm.fleet.domain.VehicleTrip;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface VehicleTripRepository extends JpaRepository<VehicleTrip, Long> {

    List<VehicleTrip> findByEmployeeIdOrderByStartTimeDesc(Long employeeId);

    // 🆕 EntityGraph එකතු කළා (මේකෙන් Employee සහ Company එකපාරම ලෝඩ් වෙනවා)
    @EntityGraph(attributePaths = {"employee", "employee.company"})
    List<VehicleTrip> findByStartTimeBetween(LocalDateTime start, LocalDateTime end);

    List<VehicleTrip> findByEmployeeIdAndStartTimeBetween(Long employeeId, LocalDateTime start, LocalDateTime end);
}