package com.acme.hrm.attendance.service;

import com.acme.hrm.attendance.domain.Attendance;
import com.acme.hrm.attendance.domain.Holiday;
import com.acme.hrm.attendance.dto.*;
import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.attendance.repository.HolidayRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeReportingPerson;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.leave.domain.CompanyLeaveSettings;
import com.acme.hrm.leave.repository.CompanyLeaveSettingsRepository;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.organization.service.ShiftService;
import com.acme.hrm.payroll.domain.CompanyPayrollSettings;
import com.acme.hrm.payroll.domain.EmployeeSalaryStructure;
import com.acme.hrm.payroll.domain.OvertimeEntry;
import com.acme.hrm.payroll.repository.CompanyPayrollSettingsRepository;
import com.acme.hrm.payroll.repository.EmployeeSalaryStructureRepository;
import com.acme.hrm.payroll.repository.OvertimeEntryRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final HolidayRepository holidayRepository;
    private final CompanyLeaveSettingsRepository leaveSettingsRepository;
    private final CompanyService companyService;
    private final ShiftService shiftService;

    private final EmployeeSalaryStructureRepository salaryStructureRepository;
    private final CompanyPayrollSettingsRepository payrollSettingsRepository;
    private final OvertimeEntryRepository overtimeEntryRepository;

    @Transactional
    public PunchResponse punch(PunchRequest request) {
        Employee employee = employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        if (employee.getBranch() == null || employee.getBranch().getLatitude() == null) {
            throw new RuntimeException("Employee's branch or Geo-fence location is not configured.");
        }

        double branchLat = employee.getBranch().getLatitude().doubleValue();
        double branchLng = employee.getBranch().getLongitude().doubleValue();
        int radius = employee.getBranch().getGeofenceRadius();

        double distance = calculateDistance(branchLat, branchLng, request.latitude(), request.longitude());
        boolean isInside = distance <= radius;
        String status = isInside ? "VALID" : "OUT_OF_FENCE";

        if (!isInside && (request.reason() == null || request.reason().trim().isEmpty())) {
            throw new RuntimeException("You are " + String.format("%.0f", distance) + "m away from the office. A reason is required to punch outside the geo-fence.");
        }

        Attendance attendance = Attendance.builder()
                .employee(employee)
                .branch(employee.getBranch())
                .punchTime(LocalDateTime.now())
                .punchType(request.punchType().toUpperCase())
                .latitude(BigDecimal.valueOf(request.latitude()))
                .longitude(BigDecimal.valueOf(request.longitude()))
                .distanceFromBranch(distance)
                .status(status)
                .reason(request.reason())
                .build();

        attendanceRepository.save(attendance);

        if ("OUT".equalsIgnoreCase(request.punchType())) {
            generateOvertimeIfEligible(employee, attendance.getPunchTime(), attendance.getPunchTime().toLocalDate());
        }

        DateTimeFormatter f = DateTimeFormatter.ofPattern("hh:mm a");
        String time = attendance.getPunchTime().format(f);

        if (!isInside) {
            return new PunchResponse("OUT_OF_FENCE",
                    String.format("Marked as Out of Fence (%.1fm away).", distance),
                    distance, request.punchType(), time);
        }
        return new PunchResponse("SUCCESS", "Punch " + request.punchType() + " recorded successfully.",
                distance, request.punchType(), time);
    }

    private void generateOvertimeIfEligible(Employee employee, LocalDateTime punchOutTime, LocalDate attendanceDate) {
        EmployeeSalaryStructure salary = salaryStructureRepository.findByEmployeeId(employee.getId()).orElse(null);
        if (salary == null || !salary.isOtEligible()) return;

        CompanyPayrollSettings settings = payrollSettingsRepository.findByCompanyId(employee.getCompany().getId()).orElse(null);
        int graceMinutes = (settings != null && settings.getOtGracePeriodMinutes() != null)
                ? settings.getOtGracePeriodMinutes() : 20;

        ShiftService.EffectiveShift shift = shiftService.getEffectiveShift(employee);
        LocalTime shiftEnd = shift.getEffectiveEnd();

        LocalTime otStartTime = shiftEnd.plusMinutes(graceMinutes);
        LocalTime actualPunchOut = punchOutTime.toLocalTime();

        if (actualPunchOut.isAfter(otStartTime)) {
            long minutesWorked = Duration.between(otStartTime, actualPunchOut).toMinutes();
            if (minutesWorked < 10) return;

            double otHours = Math.round((minutesWorked / 60.0) * 100.0) / 100.0;

            Employee supervisor = employee.getReportingPersons().stream()
                    .filter(rp -> rp.getApprovalLevel() == 1)
                    .map(EmployeeReportingPerson::getReportingPerson)
                    .findFirst().orElse(null);

            OvertimeEntry otEntry = OvertimeEntry.builder()
                    .employee(employee)
                    .otDate(attendanceDate)
                    .periodYear(attendanceDate.getYear())
                    .periodMonth(attendanceDate.getMonthValue())
                    .hours(BigDecimal.valueOf(otHours))
                    .reason("Auto-calculated (Shift End: " + shiftEnd + ", Punch Out: " + actualPunchOut + ")")
                    .status("PENDING")
                    .approver(supervisor)
                    .build();

            overtimeEntryRepository.save(otEntry);
        }
    }

    @Transactional(readOnly = true)
    public List<DailyAttendanceResponse> getDailyHistory(Long employeeId, int year, int month) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDate firstDay = yearMonth.atDay(1);
        LocalDate lastDay = yearMonth.atEndOfMonth();

        Map<LocalDate, Holiday> holidays = holidayRepository
                .findByHolidayDateBetween(firstDay, lastDay)
                .stream()
                .collect(Collectors.toMap(Holiday::getHolidayDate, h -> h));

        List<Attendance> monthAttendances = attendanceRepository.findByEmployeeIdOrderByPunchTimeDesc(employeeId)
                .stream()
                .filter(a -> {
                    LocalDate d = a.getPunchTime().toLocalDate();
                    return !d.isBefore(firstDay) && !d.isAfter(lastDay);
                })
                .toList();

        Map<LocalDate, List<Attendance>> attendanceByDate = monthAttendances.stream()
                .collect(Collectors.groupingBy(a -> a.getPunchTime().toLocalDate()));

        List<DailyAttendanceResponse> response = new ArrayList<>();

        for (LocalDate dateIterator = firstDay; !dateIterator.isAfter(lastDay); dateIterator = dateIterator.plusDays(1)) {
            final LocalDate date = dateIterator;

            String dayName = date.getDayOfWeek().name();
            DayOfWeek dow = date.getDayOfWeek();

            List<Attendance> dayPunches = new ArrayList<>(attendanceByDate.getOrDefault(date, Collections.emptyList()));
            dayPunches.sort(Comparator.comparing(Attendance::getPunchTime));

            LocalDateTime firstIn = dayPunches.stream()
                    .filter(p -> "IN".equals(p.getPunchType()))
                    .map(Attendance::getPunchTime)
                    .findFirst().orElse(null);

            LocalDateTime lastOut = dayPunches.stream()
                    .filter(p -> "OUT".equals(p.getPunchType()))
                    .map(Attendance::getPunchTime)
                    .reduce((f, s) -> s).orElse(null);

            String dayStatus;
            String statusNote = null;

            if (date.isAfter(LocalDate.now())) {
                dayStatus = "FUTURE";
            } else if (holidays.containsKey(date)) {
                dayStatus = "HOLIDAY";
                statusNote = holidays.get(date).getName();
            } else if (dow == DayOfWeek.SUNDAY) {
                dayStatus = "WEEKEND";
                statusNote = "Sunday";
            } else if (!dayPunches.isEmpty()) {
                dayStatus = "PRESENT";
                if (dow == DayOfWeek.SATURDAY) {
                    statusNote = "Saturday (Half Day)";
                }
            } else {
                if (dow == DayOfWeek.SATURDAY) {
                    dayStatus = "HALF_DAY";
                    statusNote = "Saturday (No Punches)";
                } else {
                    dayStatus = "ABSENT";
                }
            }

            String totalHours = "-";
            long lateMinutes = 0;
            long overtimeMinutes = 0;

            ShiftService.EffectiveShift shift = shiftService.getEffectiveShift(employee);
            LocalTime shiftStart = shift.getEffectiveStart();
            LocalTime shiftEnd = shift.getEffectiveEnd();

            if (firstIn != null) {
                LocalTime inTime = firstIn.toLocalTime();
                if (inTime.isAfter(shiftStart)) {
                    lateMinutes = Duration.between(shiftStart, inTime).toMinutes();
                    if (lateMinutes <= shift.getGraceMinutes()) {
                        lateMinutes = 0;
                    }
                }
            }

            if (firstIn != null && lastOut != null) {
                long minutes = Duration.between(firstIn, lastOut).toMinutes();
                totalHours = String.format("%dh %dm", minutes / 60, minutes % 60);
                LocalTime outTime = lastOut.toLocalTime();
                if (outTime.isAfter(shiftEnd))
                    overtimeMinutes = Duration.between(shiftEnd, outTime).toMinutes();
            }

            List<AttendanceResponse> mappedPunches = dayPunches.stream()
                    .map(a -> new AttendanceResponse(
                            a.getId(), a.getPunchTime(), a.getPunchType(), a.getStatus(),
                            a.getDistanceFromBranch(), a.getReason(),
                            a.getBranch() != null ? a.getBranch().getName() : null,
                            a.getLatitude(), a.getLongitude()
                    )).toList();

            response.add(new DailyAttendanceResponse(
                    date, dayName, dayStatus, statusNote,
                    firstIn, lastOut, totalHours, lateMinutes, overtimeMinutes, mappedPunches
            ));
        }

        Collections.reverse(response);
        return response;
    }

    @Transactional(readOnly = true)
    public List<AdminAttendanceResponse> getAdminAttendanceReport(
            Long companyId, Long branchId, Long departmentId, String epfNo,
            LocalDate startDateInput, LocalDate endDateInput) {

        final LocalDate startDate = startDateInput != null ? startDateInput : LocalDate.now();
        final LocalDate endDate = endDateInput != null ? endDateInput : LocalDate.now();

        List<Employee> employees = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive()) // ✅ FIXED: EmploymentStatus Enum වෙනුවට isActive() පාවිච්චි කළා
                .filter(e -> companyId == null || (e.getCompany() != null && e.getCompany().getId().equals(companyId)))
                .filter(e -> branchId == null || (e.getBranch() != null && e.getBranch().getId().equals(branchId)))
                .filter(e -> departmentId == null || (e.getDepartment() != null && e.getDepartment().getId().equals(departmentId)))
                .filter(e -> {
                    if (epfNo == null || epfNo.trim().isEmpty()) return true;
                    String q = epfNo.trim().toLowerCase();
                    String empEpf = e.getEpfNo() != null ? e.getEpfNo().toLowerCase() : "";
                    String empNo = e.getEmpNo() != null ? e.getEmpNo().toLowerCase() : "";
                    String fName = e.getFirstName() != null ? e.getFirstName().toLowerCase() : "";
                    String lName = e.getLastName() != null ? e.getLastName().toLowerCase() : "";
                    return empEpf.contains(q) || empNo.contains(q) || fName.contains(q) || lName.contains(q);
                })
                .collect(Collectors.toList());

        if (employees.isEmpty()) return new ArrayList<>();

        List<Holiday> holidays = holidayRepository.findByHolidayDateBetween(startDate, endDate);
        Set<LocalDate> holidayDates = holidays.stream().map(Holiday::getHolidayDate).collect(Collectors.toSet());

        CompanyLeaveSettings leaveSettings = null;
        if (companyId != null) {
            leaveSettings = leaveSettingsRepository.findByCompanyId(companyId).orElse(null);
        }

        Set<Long> empIds = employees.stream().map(Employee::getId).collect(Collectors.toSet());
        List<Attendance> allAttendances = attendanceRepository.findAll().stream()
                .filter(a -> a.getEmployee() != null && empIds.contains(a.getEmployee().getId()))
                .filter(a -> !a.getPunchTime().toLocalDate().isBefore(startDate) && !a.getPunchTime().toLocalDate().isAfter(endDate))
                .toList();

        Map<String, List<Attendance>> grouped = allAttendances.stream()
                .collect(Collectors.groupingBy(a -> a.getEmployee().getId() + "_" + a.getPunchTime().toLocalDate()));

        List<AdminAttendanceResponse> response = new ArrayList<>();

        for (LocalDate date = startDate; !date.isAfter(endDate); date = date.plusDays(1)) {
            final LocalDate currentDate = date;
            boolean isHoliday = holidayDates.contains(currentDate);
            boolean isSunday = currentDate.getDayOfWeek() == DayOfWeek.SUNDAY;
            boolean isSaturday = currentDate.getDayOfWeek() == DayOfWeek.SATURDAY;

            boolean saturdayHalfDay = leaveSettings != null && leaveSettings.isSaturdayHalfDay();
            boolean sundayWorking = leaveSettings != null && leaveSettings.isSundayWorking();

            for (Employee emp : employees) {
                String key = emp.getId() + "_" + currentDate;
                List<Attendance> dayPunches = grouped.getOrDefault(key, Collections.emptyList());
                dayPunches.sort(Comparator.comparing(Attendance::getPunchTime));

                LocalDateTime firstIn = dayPunches.stream().filter(p -> "IN".equals(p.getPunchType())).map(Attendance::getPunchTime).findFirst().orElse(null);
                LocalDateTime lastOut = dayPunches.stream().filter(p -> "OUT".equals(p.getPunchType())).map(Attendance::getPunchTime).reduce((f, s) -> s).orElse(null);

                String totalHours = "-"; long lateMinutes = 0; long overtimeMinutes = 0;

                ShiftService.EffectiveShift shift = shiftService.getEffectiveShift(emp);
                LocalTime shiftStart = shift.getEffectiveStart();
                LocalTime shiftEnd = shift.getEffectiveEnd();

                if (firstIn != null) {
                    LocalTime inTime = firstIn.toLocalTime();
                    if (inTime.isAfter(shiftStart)) {
                        lateMinutes = Duration.between(shiftStart, inTime).toMinutes();
                        if (lateMinutes <= shift.getGraceMinutes()) lateMinutes = 0;
                    }
                }
                if (firstIn != null && lastOut != null) {
                    long minutes = Duration.between(firstIn, lastOut).toMinutes();
                    totalHours = String.format("%dh %dm", minutes / 60, minutes % 60);
                    LocalTime outTime = lastOut.toLocalTime();
                    if (outTime.isAfter(shiftEnd)) overtimeMinutes = Duration.between(shiftEnd, outTime).toMinutes();
                }

                String status;
                if (!dayPunches.isEmpty()) {
                    boolean hasValid = dayPunches.stream().anyMatch(p -> "VALID".equals(p.getStatus()));
                    status = hasValid ? "Present" : "Present (Out of Fence)";
                } else {
                    if (isHoliday) {
                        status = "Holiday";
                    } else if (isSunday && !sundayWorking) {
                        status = "Weekend";
                    } else if (isSaturday && !saturdayHalfDay) {
                        status = "Weekend";
                    } else {
                        status = "Absent";
                    }
                }

                List<AttendanceResponse> punches = dayPunches.stream()
                        .map(a -> new AttendanceResponse(
                                a.getId(), a.getPunchTime(), a.getPunchType(), a.getStatus(),
                                a.getDistanceFromBranch(), a.getReason(),
                                a.getBranch() != null ? a.getBranch().getName() : null,
                                a.getLatitude(), a.getLongitude()
                        )).toList();

                response.add(new AdminAttendanceResponse(
                        emp.getId(), emp.getFirstName() + " " + emp.getLastName(), emp.getEmpNo(), emp.getEpfNo(),
                        emp.getCompany() != null ? emp.getCompany().getName() : "N/A",
                        emp.getDepartment() != null ? emp.getDepartment().getName() : "N/A",
                        emp.getBranch() != null ? emp.getBranch().getName() : "N/A",
                        currentDate, firstIn, lastOut, totalHours, lateMinutes, overtimeMinutes, status, punches
                ));
            }
        }

        response.sort(Comparator.comparing(AdminAttendanceResponse::date).reversed()
                .thenComparing(AdminAttendanceResponse::employeeName));
        return response;
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latD = Math.toRadians(lat2 - lat1);
        double lonD = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latD / 2) * Math.sin(latD / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonD / 2) * Math.sin(lonD / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return (R * c) * 1000;
    }

    @Transactional(readOnly = true)
    public List<AdminAttendanceResponse> getSupervisorAttendanceReport(
            Long companyId, Long branchId, Long departmentId, String epfNo,
            LocalDate startDate, LocalDate endDate) {

        Long currentEmpId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (currentEmpId == null) return List.of();

        List<Long> subordinateIds = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive())
                .filter(e -> e.getReportingPersons().stream()
                        .anyMatch(rp -> rp.getReportingPerson().getId().equals(currentEmpId)))
                .map(Employee::getId).toList();

        if (subordinateIds.isEmpty()) return List.of();

        List<Attendance> records = attendanceRepository.findAll().stream()
                .filter(a -> a.getEmployee() != null && subordinateIds.contains(a.getEmployee().getId())).toList();

        List<Attendance> filteredRecords = records.stream()
                .filter(a -> companyId == null || (a.getEmployee().getCompany() != null && a.getEmployee().getCompany().getId().equals(companyId)))
                .filter(a -> branchId == null || (a.getEmployee().getBranch() != null && a.getEmployee().getBranch().getId().equals(branchId)))
                .filter(a -> departmentId == null || (a.getEmployee().getDepartment() != null && a.getEmployee().getDepartment().getId().equals(departmentId)))
                .filter(a -> {
                    if (epfNo == null || epfNo.trim().isEmpty()) return true;
                    String q = epfNo.trim().toLowerCase();
                    String empEpf = a.getEmployee().getEpfNo() != null ? a.getEmployee().getEpfNo().toLowerCase() : "";
                    String empNo = a.getEmployee().getEmpNo() != null ? a.getEmployee().getEmpNo().toLowerCase() : "";
                    String fName = a.getEmployee().getFirstName() != null ? a.getEmployee().getFirstName().toLowerCase() : "";
                    String lName = a.getEmployee().getLastName() != null ? a.getEmployee().getLastName().toLowerCase() : "";
                    return empEpf.contains(q) || empNo.contains(q) || fName.contains(q) || lName.contains(q);
                })
                .filter(a -> startDate == null || !a.getPunchTime().toLocalDate().isBefore(startDate))
                .filter(a -> endDate == null || !a.getPunchTime().toLocalDate().isAfter(endDate))
                .toList();

        Map<String, List<Attendance>> grouped = filteredRecords.stream()
                .collect(Collectors.groupingBy(a -> a.getEmployee().getId() + "_" + a.getPunchTime().toLocalDate()));

        return grouped.values().stream().map(dayPunches -> {
            dayPunches.sort(Comparator.comparing(Attendance::getPunchTime));
            Attendance firstPunch = dayPunches.get(0);
            Employee emp = firstPunch.getEmployee();

            LocalDateTime firstIn = dayPunches.stream().filter(p -> "IN".equals(p.getPunchType()))
                    .map(Attendance::getPunchTime).findFirst().orElse(null);
            LocalDateTime lastOut = dayPunches.stream().filter(p -> "OUT".equals(p.getPunchType()))
                    .map(Attendance::getPunchTime).reduce((f, s) -> s).orElse(null);

            String totalHours = "-"; long lateMinutes = 0; long overtimeMinutes = 0;

            ShiftService.EffectiveShift shift = shiftService.getEffectiveShift(emp);
            LocalTime shiftStart = shift.getEffectiveStart();
            LocalTime shiftEnd = shift.getEffectiveEnd();

            if (firstIn != null) {
                LocalTime inTime = firstIn.toLocalTime();
                if (inTime.isAfter(shiftStart)) {
                    lateMinutes = Duration.between(shiftStart, inTime).toMinutes();
                    if (lateMinutes <= shift.getGraceMinutes()) lateMinutes = 0;
                }
            }
            if (firstIn != null && lastOut != null) {
                long minutes = Duration.between(firstIn, lastOut).toMinutes();
                totalHours = String.format("%dh %dm", minutes / 60, minutes % 60);
                LocalTime outTime = lastOut.toLocalTime();
                if (outTime.isAfter(shiftEnd)) overtimeMinutes = Duration.between(shiftEnd, outTime).toMinutes();
            }

            boolean hasValid = dayPunches.stream().anyMatch(p -> "VALID".equals(p.getStatus()));
            boolean hasOutOfFence = dayPunches.stream().anyMatch(p -> "OUT_OF_FENCE".equals(p.getStatus()));

            String status;
            if (hasValid) {
                status = "Present";
            } else if (hasOutOfFence) {
                status = "Present (Out of Fence)";
            } else {
                status = "Absent";
            }

            List<AttendanceResponse> punches = dayPunches.stream()
                    .map(a -> new AttendanceResponse(
                            a.getId(), a.getPunchTime(), a.getPunchType(), a.getStatus(),
                            a.getDistanceFromBranch(), a.getReason(),
                            a.getBranch() != null ? a.getBranch().getName() : null,
                            a.getLatitude(), a.getLongitude()
                    )).toList();

            return new AdminAttendanceResponse(
                    emp.getId(), emp.getFirstName() + " " + emp.getLastName(), emp.getEmpNo(), emp.getEpfNo(),
                    emp.getCompany() != null ? emp.getCompany().getName() : "N/A",
                    emp.getDepartment() != null ? emp.getDepartment().getName() : "N/A",
                    firstPunch.getBranch() != null ? firstPunch.getBranch().getName() : "N/A",
                    firstPunch.getPunchTime().toLocalDate(), firstIn, lastOut, totalHours,
                    lateMinutes, overtimeMinutes, status, punches
            );
        }).sorted((a, b) -> b.date().compareTo(a.date())).toList();
    }
}