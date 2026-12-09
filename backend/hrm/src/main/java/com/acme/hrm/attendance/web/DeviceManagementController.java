package com.acme.hrm.attendance.web;

import com.acme.hrm.attendance.domain.Attendance;
import com.acme.hrm.attendance.domain.AttendanceDevice;
import com.acme.hrm.attendance.domain.DeviceCommand;
import com.acme.hrm.attendance.domain.EmployeeDeviceMapping;
import com.acme.hrm.attendance.dto.DeviceRequest;
import com.acme.hrm.attendance.repository.AttendanceDeviceRepository;
import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.attendance.repository.DeviceCommandRepository;
import com.acme.hrm.attendance.repository.EmployeeDeviceMappingRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.time.LocalDate;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
public class DeviceManagementController {

    private final AttendanceDeviceRepository deviceRepository;
    private final EmployeeRepository employeeRepository;
    private final DeviceCommandRepository commandRepository;
    private final AttendanceRepository attendanceRepository;
    private final EmployeeDeviceMappingRepository mappingRepository;

    @GetMapping
    public List<AttendanceDevice> getAll() {
        return deviceRepository.findAll().stream().filter(d -> !d.isDeleted()).toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<AttendanceDevice> getDeviceById(@PathVariable Long id) {
        AttendanceDevice device = deviceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Device not found"));
        return ResponseEntity.ok(device);
    }

    @PostMapping
    public AttendanceDevice create(@RequestBody DeviceRequest request) {
        if (deviceRepository.findBySerialNumber(request.serialNumber()).isPresent()) {
            throw new RuntimeException("Device with this Serial Number already exists!");
        }
        AttendanceDevice device = AttendanceDevice.builder()
                .serialNumber(request.serialNumber())
                .name(request.name())
                .location(request.location())
                .active(true)
                .build();
        return deviceRepository.save(device);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        deviceRepository.findById(id).ifPresent(d -> {
            d.setDeleted(true);
            deviceRepository.save(d);
        });
    }

    @Transactional(readOnly = true)
    @GetMapping("/{deviceId}/mapped-employees")
    public List<Map<String, Object>> getMappedEmployeesDetails(@PathVariable Long deviceId) {
        List<Map<String, Object>> result = new ArrayList<>();

        List<EmployeeDeviceMapping> mappings = mappingRepository.findByDeviceIdAndDeletedFalse(deviceId);

        for (EmployeeDeviceMapping m : mappings) {
            try {
                Employee e = m.getEmployee();
                if (e != null) {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", e.getId());
                    map.put("empNo", e.getEmpNo() != null ? e.getEmpNo() : "-");
                    map.put("name", (e.getFirstName() != null ? e.getFirstName() : "") + " " + (e.getLastName() != null ? e.getLastName() : ""));

                    String deptName = "-";
                    try {
                        if (e.getDepartment() != null) deptName = e.getDepartment().getName();
                    } catch (Exception ex) {
                        deptName = "-";
                    }
                    map.put("department", deptName);

                    String compName = "-";
                    try {
                        if (e.getCompany() != null) compName = e.getCompany().getName();
                    } catch (Exception ex) {
                        compName = "-";
                    }
                    map.put("companyName", compName);

                    result.add(map);
                }
            } catch (Exception ex) {
                System.err.println("Error mapping employee: " + ex.getMessage());
            }
        }
        return result;
    }

    @Transactional(readOnly = true)
    @GetMapping("/available-employees")
    public List<Map<String, Object>> getAvailableEmployees(@RequestParam(required = false) Long deviceId) {
        List<Long> mappedEmpIds = deviceId != null
                ? mappingRepository.findByDeviceIdAndDeletedFalse(deviceId).stream().map(m -> m.getEmployee().getId()).toList()
                : List.of();

        List<Map<String, Object>> result = new ArrayList<>();

        for (Employee e : employeeRepository.findAll()) {
            if (e.isDeleted() || !e.isActive() || mappedEmpIds.contains(e.getId())) continue;

            try {
                Map<String, Object> map = new HashMap<>();
                map.put("id", e.getId());
                map.put("empNo", e.getEmpNo());
                map.put("name", e.getFirstName() + " " + e.getLastName());
                String deptName = "-";
                if (e.getDepartment() != null) deptName = e.getDepartment().getName();
                map.put("department", deptName);
                result.add(map);
            } catch (Exception ex) {
                // Lazy error එකක් ආවොත් මේකෙන් අල්ලගන්නවා
            }
        }
        return result;
    }

    @Transactional
    @PostMapping("/{deviceId}/push-employees")
    public ResponseEntity<String> pushEmployees(
            @PathVariable Long deviceId,
            @RequestBody List<Long> employeeIds) {

        AttendanceDevice device = deviceRepository.findById(deviceId)
                .orElseThrow(() -> new RuntimeException("Device not found"));

        int count = 0;
        for (Long empId : employeeIds) {
            Employee emp = employeeRepository.findById(empId).orElse(null);
            if (emp != null && emp.getEmpNo() != null && !emp.getEmpNo().isEmpty()) {
                String command = String.format(
                        "C:1:DATA UPDATE USERINFO PIN=%s\tName=%s %s\tPri=0\tPasswd=\tCard=\tGrp=1\tTZ=1\tVerify=1",
                        emp.getEmpNo(), emp.getFirstName() != null ? emp.getFirstName() : "", emp.getLastName() != null ? emp.getLastName() : ""
                );
                commandRepository.save(DeviceCommand.builder().serialNumber(device.getSerialNumber()).command(command).build());

                boolean alreadyMapped = mappingRepository.existsByEmployeeIdAndDeviceIdAndDeletedFalse(empId, deviceId);
                if (!alreadyMapped) {
                    mappingRepository.save(EmployeeDeviceMapping.builder().employee(emp).device(device).build());
                }
                count++;
            }
        }
        if (count == 0) return ResponseEntity.badRequest().body("No valid employees selected.");
        return ResponseEntity.ok(count + " employees queued to push to device.");
    }

    @Transactional(readOnly = true)
    @GetMapping("/{deviceId}/attendance")
    public Map<String, Object> getDeviceAttendance(
            @PathVariable Long deviceId,

            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate,

            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) String search
    ) {
        AttendanceDevice device = deviceRepository.findById(deviceId)
                .orElseThrow(() -> new RuntimeException("Device not found"));

        if (page < 0) {
            throw new IllegalArgumentException("Page must be zero or greater");
        }

        if (size != 15 && size != 25 && size != 50 && size != 150) {
            throw new IllegalArgumentException(
                    "Page size must be 15, 25, 50 or 150"
            );
        }

        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException(
                    "From date cannot be after To date"
            );
        }

        String reason = "Biometric Device: " + device.getName();

        LocalDateTime startDate = fromDate != null
                ? fromDate.atStartOfDay()
                : null;

        LocalDateTime endDate = toDate != null
                ? toDate.plusDays(1).atStartOfDay()
                : null;

        String searchTerm = search != null && !search.isBlank()
                ? search.trim()
                : null;

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "punchTime")
        );

        Page<Attendance> attendancePage =
                attendanceRepository.searchDeviceAttendance(
                        reason,
                        startDate,
                        endDate,
                        companyId,
                        searchTerm,
                        pageable
                );

        List<Map<String, Object>> records = attendancePage.getContent()
                .stream()
                .map(a -> {
                    Map<String, Object> map = new HashMap<>();

                    map.put("id", a.getId());
                    map.put("punchTime", a.getPunchTime());
                    map.put("punchType", a.getPunchType());

                    Employee employee = a.getEmployee();

                    Map<String, Object> empMap = new HashMap<>();

                    empMap.put("empNo", employee.getEmpNo());
                    empMap.put("epfNo", employee.getEpfNo());
                    empMap.put("firstName", employee.getFirstName());
                    empMap.put("lastName", employee.getLastName());

                    if (employee.getCompany() != null) {
                        empMap.put("companyId", employee.getCompany().getId());
                        empMap.put("companyName", employee.getCompany().getName());
                    } else {
                        empMap.put("companyId", null);
                        empMap.put("companyName", "-");
                    }

                    map.put("employee", empMap);

                    return map;
                })
                .toList();

        List<Map<String, Object>> companies =
                attendanceRepository.findDeviceAttendanceCompanies(reason)
                        .stream()
                        .map(row -> {
                            Map<String, Object> company = new HashMap<>();
                            company.put("id", row[0]);
                            company.put("name", row[1]);
                            return company;
                        })
                        .toList();

        Map<String, Object> response = new HashMap<>();

        response.put("records", records);
        response.put("companies", companies);
        response.put("currentPage", attendancePage.getNumber());
        response.put("pageSize", attendancePage.getSize());
        response.put("totalElements", attendancePage.getTotalElements());
        response.put("totalPages", attendancePage.getTotalPages());

        return response;
    }
}
