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
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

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
    public List<Map<String, Object>> getDeviceAttendance(@PathVariable Long deviceId) {
        AttendanceDevice device = deviceRepository.findById(deviceId)
                .orElseThrow(() -> new RuntimeException("Device not found"));

        String reason = "Biometric Device: " + device.getName();
        List<Map<String, Object>> result = new ArrayList<>();

        for (Attendance a : attendanceRepository.findAll()) {
            if (reason.equals(a.getReason())) {
                try {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", a.getId());
                    map.put("punchTime", a.getPunchTime());
                    map.put("punchType", a.getPunchType());

                    if (a.getEmployee() != null) {
                        Map<String, String> empMap = new HashMap<>();
                        empMap.put("empNo", a.getEmployee().getEmpNo());
                        empMap.put("epfNo", a.getEmployee().getEpfNo());
                        empMap.put("companyName", a.getEmployee().getCompany() != null ? a.getEmployee().getCompany().getName() : "-");
                        empMap.put("firstName", a.getEmployee().getFirstName());
                        empMap.put("lastName", a.getEmployee().getLastName());
                        map.put("employee", empMap);
                    }
                    result.add(map);
                } catch (Exception ex) {
                    System.err.println("Error mapping attendance: " + ex.getMessage());
                }
            }
        }

        return result.stream()
                .sorted((a, b) -> ((java.time.LocalDateTime) b.get("punchTime")).compareTo((java.time.LocalDateTime) a.get("punchTime")))
                .limit(100)
                .collect(Collectors.toList());
    }
}