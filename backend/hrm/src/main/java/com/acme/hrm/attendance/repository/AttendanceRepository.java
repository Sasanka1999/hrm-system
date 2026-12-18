
package com.acme.hrm.attendance.repository;

import com.acme.hrm.attendance.domain.Attendance;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    List<Attendance> findByEmployeeIdOrderByPunchTimeDesc(Long employeeId);

    Attendance findTopByEmployeeIdOrderByPunchTimeDesc(Long employeeId);

    List<Attendance> findByBranchIdOrderByPunchTimeDesc(Long branchId);

    boolean existsByEmployeeIdAndPunchTimeAndReason(Long employeeId, LocalDateTime punchTime, String reason);

    List<Attendance> findByEmployeeIdAndPunchTimeBetween(
            Long employeeId,
            LocalDateTime start,
            LocalDateTime end
    );

    @Query(
            value = """
            SELECT a
            FROM Attendance a
            JOIN a.employee e
            JOIN e.company c
            WHERE a.reason = :reason
              AND (:fromDate IS NULL OR a.punchTime >= :fromDate)
              AND (:toDate IS NULL OR a.punchTime < :toDate)
              AND (:companyId IS NULL OR c.id = :companyId)
              AND (
                    :search IS NULL
                    OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(e.empNo) LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(CONCAT(e.firstName, ' ', e.lastName))
                       LIKE LOWER(CONCAT('%', :search, '%'))
              )
            ORDER BY a.punchTime DESC
            """,
            countQuery = """
            SELECT COUNT(a)
            FROM Attendance a
            JOIN a.employee e
            JOIN e.company c
            WHERE a.reason = :reason
              AND (:fromDate IS NULL OR a.punchTime >= :fromDate)
              AND (:toDate IS NULL OR a.punchTime < :toDate)
              AND (:companyId IS NULL OR c.id = :companyId)
              AND (
                    :search IS NULL
                    OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(e.empNo) LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(CONCAT(e.firstName, ' ', e.lastName))
                       LIKE LOWER(CONCAT('%', :search, '%'))
              )
            """
    )
    Page<Attendance> searchDeviceAttendance(
            @Param("reason") String reason,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("companyId") Long companyId,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("""
        SELECT DISTINCT c.id, c.name
        FROM Attendance a
        JOIN a.employee e
        JOIN e.company c
        WHERE a.reason = :reason
        ORDER BY c.name
        """)
    List<Object[]> findDeviceAttendanceCompanies(
            @Param("reason") String reason
    );
}

