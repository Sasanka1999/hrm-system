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

    // 1. සියලුම Devices ලා ගන්නවා (List එකට)
    @GetMapping
    public List<AttendanceDevice> getAll() {
        return deviceRepository.findAll().stream().filter(d -> !d.isDeleted()).toList();
    }

    // 2. එක Device එකක විස්තර විතරක් ගන්නවා (Details Page එකට)
    @GetMapping("/{id}")
    public ResponseEntity<AttendanceDevice> getDeviceById(@PathVariable Long id) {
        AttendanceDevice device = deviceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Device not found"));
        return ResponseEntity.ok(device);
    }

    // 3. අලුත් Device එකක් Add කරනවා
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

    // 4. Device එකක් Delete කරනවා
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        deviceRepository.findById(id).ifPresent(d -> {
            d.setDeleted(true);
            deviceRepository.save(d);
        });
    }

    // 5. මේ Device එකට මැප් වෙච්ච අයව ගන්නවා
    @GetMapping("/{deviceId}/employees")
    public List<Long> getMappedEmployees(@PathVariable Long deviceId) {
        return mappingRepository.findByDeviceIdAndDeletedFalse(deviceId).stream()
                .map(m -> m.getEmployee().getId())
                .toList();
    }

    // 🆕 6. හැම Employee කෙනෙක්වම ගන්නවා (Frontend Modal එකට)
    @Transactional(readOnly = true) // 🆕 LazyInitializationException එක නිවැරදි කරන්න
    @GetMapping("/available-employees")
    public List<Map<String, Object>> getAvailableEmployees() {
        return employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive())
                .map(e -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", e.getId());
                    map.put("empNo", e.getEmpNo());
                    map.put("name", e.getFirstName() + " " + e.getLastName());
                    // 🆕 Department එක null වෙන්න පුළුවන් නිසා ඒක හරියටම හදන්න
                    String deptName = "-";
                    try {
                        if (e.getDepartment() != null) {
                            deptName = e.getDepartment().getName();
                        }
                    } catch (Exception ex) {
                        deptName = "-";
                    }
                    map.put("department", deptName);
                    return map;
                })
                .collect(Collectors.toList());
    }

    // 7. EMPLOYEES DEVICE එකට PUSH කරන ENDPOINT එක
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
                        emp.getEmpNo(),
                        emp.getFirstName() != null ? emp.getFirstName() : "",
                        emp.getLastName() != null ? emp.getLastName() : ""
                );

                DeviceCommand cmd = DeviceCommand.builder()
                        .serialNumber(device.getSerialNumber())
                        .command(command)
                        .build();
                commandRepository.save(cmd);

                boolean alreadyMapped = mappingRepository.existsByEmployeeIdAndDeviceIdAndDeletedFalse(empId, deviceId);
                if (!alreadyMapped) {
                    EmployeeDeviceMapping mapping = EmployeeDeviceMapping.builder()
                            .employee(emp)
                            .device(device)
                            .build();
                    mappingRepository.save(mapping);
                }
                count++;
            }
        }
        if (count == 0) return ResponseEntity.badRequest().body("No valid employees selected.");
        return ResponseEntity.ok(count + " employees queued to push to device.");
    }

    // 8. DEVICE එකේ ATTENDANCE විතරක් ගන්නා ENDPOINT එක
    @Transactional(readOnly = true)
    @GetMapping("/{deviceId}/attendance")
    public List<Map<String, Object>> getDeviceAttendance(@PathVariable Long deviceId) {
        AttendanceDevice device = deviceRepository.findById(deviceId)
                .orElseThrow(() -> new RuntimeException("Device not found"));

        String reason = "Biometric Device: " + device.getName();

        return attendanceRepository.findAll().stream()
                .filter(a -> reason.equals(a.getReason()))
                .sorted((a, b) -> b.getPunchTime().compareTo(a.getPunchTime()))
                .limit(100)
                .map(a -> {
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
                    return map;
                })
                .toList();
    }
}