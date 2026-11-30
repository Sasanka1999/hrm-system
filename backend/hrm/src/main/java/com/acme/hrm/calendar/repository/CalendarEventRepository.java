package com.acme.hrm.calendar.repository;

import com.acme.hrm.calendar.domain.CalendarEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {

    // 🆕 e.isDeleted වෙනුවට e.deleted දැම්මා
    @Query("SELECT e FROM CalendarEvent e WHERE e.company.id = :companyId AND e.deleted = false " +
            "AND (e.employee.id IS NULL OR e.employee.id = :employeeId) " +
            "AND e.startTime >= :startOfMonth AND e.startTime <= :endOfMonth " +
            "ORDER BY e.startTime ASC")
    List<CalendarEvent> findEventsForMonth(
            @Param("companyId") Long companyId,
            @Param("employeeId") Long employeeId,
            @Param("startOfMonth") LocalDateTime startOfMonth,
            @Param("endOfMonth") LocalDateTime endOfMonth
    );

    // 🆕 මේකෙත් e.deleted දැම්මා
    @Query("SELECT e FROM CalendarEvent e WHERE e.company.id = :companyId AND e.deleted = false " +
            "AND (e.employee.id IS NULL OR e.employee.id = :employeeId) " +
            "AND e.startTime BETWEEN :now AND :futureTime ORDER BY e.startTime ASC")
    List<CalendarEvent> findUpcomingEvents(
            @Param("companyId") Long companyId,
            @Param("employeeId") Long employeeId,
            @Param("now") LocalDateTime now,
            @Param("futureTime") LocalDateTime futureTime
    );
}