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

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/iclock")
@RequiredArgsConstructor
public class ADMSController {

    private final AttendanceDeviceRepository deviceRepository;
    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final DeviceCommandRepository commandRepository;

    @GetMapping("/cdata")
    public String handshake(@RequestParam("SN") String serialNumber,
                            @RequestParam(value = "options", required = false) String options) {
        // ... (handshake එක එහෙමම තියන්න)
        deviceRepository.findBySerialNumber(serialNumber).ifPresentOrElse(
                device -> { device.setLastPingTime(LocalDateTime.now()); deviceRepository.save(device); },
                () -> log.warn("Unknown device pinged: {}", serialNumber)
        );
        return "GET OPTION FROM: " + serialNumber + "\nStamp=9999\nOpStamp=9999\nErrorDelay=30\nDelay=10\nTransTimes=00:00;14:05\nTransInterval=1\nTransFlag=TransData AttLog OpLog\nTimeZone=330\nRealtime=1\nEncrypt=0\n";
    }

    @GetMapping("/getrequest")
    public String getRequest(@RequestParam("SN") String serialNumber) {
        // ... (getRequest එක එහෙමම තියන්න)
        deviceRepository.findBySerialNumber(serialNumber).ifPresent(device -> {
            device.setLastPingTime(LocalDateTime.now());
            deviceRepository.save(device);
        });
        List<DeviceCommand> commands = commandRepository.findBySerialNumberAndDeletedFalseOrderByIdAsc(serialNumber);
        if (!commands.isEmpty()) {
            StringBuilder response = new StringBuilder();
            for (DeviceCommand cmd : commands) {
                response.append(cmd.getCommand()).append("\n");
                cmd.setDeleted(true);
                commandRepository.save(cmd);
            }
            return response.toString();
        }
        return "OK";
    }

    @PostMapping("/cdata")
    public String receiveAttendance(
            @RequestParam("SN") String serialNumber,
            @RequestParam("table") String table,
            @RequestBody String body) {

        log.info("Received data from SN: {}, Table: {}", serialNumber, table);

        if ("ATTLOG".equals(table)) {
            log.info("RAW ATTLOG from device {}: {}", serialNumber, body);
        }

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

                    try {
                        Employee employee = employeeRepository.findByEmpNo(empNo).orElse(null);
                        if (employee != null) {
                            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
                            LocalDateTime punchTime = LocalDateTime.parse(dateTimeStr, formatter);

                            // 🆕 1st IN, Last OUT Logic
                            LocalDate punchDate = punchTime.toLocalDate();
                            List<Attendance> todayPunches = attendanceRepository.findByEmployeeIdAndPunchTimeBetween(
                                    employee.getId(), punchDate.atStartOfDay(), punchDate.atTime(LocalTime.MAX));

                            String punchType = "IN"; // Default
                            if (!todayPunches.isEmpty()) {
                                // අද දවසේ අන්තිම punch එක බලමු
                                todayPunches.sort(Comparator.comparing(Attendance::getPunchTime));
                                Attendance lastPunch = todayPunches.get(todayPunches.size() - 1);
                                if ("IN".equals(lastPunch.getPunchType())) {
                                    punchType = "OUT";
                                } else {
                                    punchType = "IN";
                                }
                            }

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
                            log.info("Saved attendance for {} at {} as {}", empNo, punchTime, punchType);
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