package com.acme.hrm.attendance.web;

import com.acme.hrm.attendance.domain.Attendance;
import com.acme.hrm.attendance.domain.AttendanceDevice;
import com.acme.hrm.attendance.domain.DeviceCommand;
import com.acme.hrm.attendance.repository.AttendanceDeviceRepository;
import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.attendance.repository.DeviceCommandRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/iclock")
@RequiredArgsConstructor
public class ADMSController {

    private final AttendanceDeviceRepository deviceRepository;
    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final DeviceCommandRepository commandRepository; // 🆕

    // 1. Device Handshake / Heartbeat
    @GetMapping("/cdata")
    public String handshake(@RequestParam("SN") String serialNumber,
                            @RequestParam(value = "options", required = false) String options) {
        log.info("ADMS Heartbeat from SN: {}", serialNumber);

        deviceRepository.findBySerialNumber(serialNumber).ifPresentOrElse(
                device -> {
                    device.setLastPingTime(LocalDateTime.now());
                    deviceRepository.save(device);
                },
                () -> log.warn("Unknown device pinged: {}", serialNumber)
        );

        return "GET OPTION FROM: " + serialNumber + "\n" +
                "Stamp=9999\n" +
                "OpStamp=9999\n" +
                "ErrorDelay=30\n" +
                "Delay=10\n" +
                "TransTimes=00:00;14:05\n" +
                "TransInterval=1\n" +
                "TransFlag=TransData AttLog OpLog\n" +
                "TimeZone=5\n" +
                "Realtime=1\n" +
                "Encrypt=0\n";
    }

    // 2. Device එකෙන් Command ඉල්ලන විට (අපේ Queue එකේ තියෙන වැඩ යවනවා)
    @GetMapping("/getrequest")
    public String getRequest(@RequestParam("SN") String serialNumber) {
        deviceRepository.findBySerialNumber(serialNumber).ifPresent(device -> {
            device.setLastPingTime(LocalDateTime.now());
            deviceRepository.save(device);
        });

        // 🆕 Queue එකේ තියෙන Commands ටික ගන්නවා (Method name fixed here!)
        List<DeviceCommand> commands = commandRepository.findBySerialNumberAndDeletedFalseOrderByIdAsc(serialNumber);

        if (!commands.isEmpty()) {
            StringBuilder response = new StringBuilder();
            for (DeviceCommand cmd : commands) {
                response.append(cmd.getCommand()).append("\n");
                // යැව්වට පස්සේ ඩිලීට් කරනවා (ආයේ යවන්නේ නැති වෙන්න)
                cmd.setDeleted(true);
                commandRepository.save(cmd);
            }
            log.info("Sending {} commands to device {}", commands.size(), serialNumber);
            return response.toString();
        }

        return "OK";
    }

    // 3. Device එකෙන් Attendance දත්ත එවන විට (ATTLOG)
    @PostMapping("/cdata")
    public String receiveAttendance(
            @RequestParam("SN") String serialNumber,
            @RequestParam("table") String table,
            @RequestBody String body) {

        log.info("Received data from SN: {}, Table: {}", serialNumber, table);

        if ("ATTLOG".equals(table)) {
            AttendanceDevice device = deviceRepository.findBySerialNumber(serialNumber).orElse(null);
            if (device == null) return "OK";

            device.setLastPingTime(LocalDateTime.now());
            deviceRepository.save(device);

            String[] lines = body.split("\n");
            for (String line : lines) {
                if (line.trim().isEmpty()) continue;

                String[] parts = line.split("\t");
                if (parts.length >= 2) {
                    String empNo = parts[0].trim();
                    String dateTimeStr = parts[1].trim();
                    String status = parts.length > 2 ? parts[2].trim() : "0";

                    try {
                        Employee employee = employeeRepository.findByEmpNo(empNo).orElse(null);
                        if (employee != null) {
                            String punchType = "0".equals(status) ? "IN" : "OUT";

                            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
                            LocalDateTime punchTime = LocalDateTime.parse(dateTimeStr, formatter);

                            Attendance attendance = Attendance.builder()
                                    .employee(employee)
                                    .branch(employee.getBranch())
                                    .punchTime(punchTime)
                                    .punchType(punchType)
                                    .latitude(java.math.BigDecimal.valueOf(0))
                                    .longitude(java.math.BigDecimal.valueOf(0))
                                    .distanceFromBranch(0.0)
                                    .status("VALID")
                                    .reason("Biometric Device: " + device.getName())
                                    .build();

                            attendanceRepository.save(attendance);
                            log.info("Saved attendance for {} at {}", empNo, punchTime);
                        }
                    } catch (Exception e) {
                        log.error("Failed to parse line: {}", line, e);
                    }
                }
            }
        }
        return "OK";
    }
}