package com.acme.hrm.attendance.service;

import com.acme.hrm.attendance.domain.Attendance;
import com.acme.hrm.attendance.domain.AttendanceAdjustment;
import com.acme.hrm.attendance.dto.AdjustmentRequestDto;
import com.acme.hrm.attendance.dto.AdjustmentResponse;
import com.acme.hrm.attendance.repository.AttendanceAdjustmentRepository;
import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeReportingPerson;
import com.acme.hrm.employee.repository.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AttendanceAdjustmentService {

    private final AttendanceAdjustmentRepository adjustmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional
    public AdjustmentResponse applyAdjustment(AdjustmentRequestDto request) {
        Employee employee = employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        // Level 1 Reporting Person ව හොයාගන්නවා
        Employee currentApprover = employee.getReportingPersons().stream()
                .filter(erp -> erp.getApprovalLevel() == 1)
                .map(EmployeeReportingPerson::getReportingPerson)
                .findFirst().orElse(null);

        AttendanceAdjustment adjustment = AttendanceAdjustment.builder()
                .employee(employee)
                .punchTime(request.punchTime())
                .punchType(request.punchType().toUpperCase())
                .reason(request.reason())
                .status(currentApprover == null ? "APPROVED" : "PENDING")
                .currentApprover(currentApprover)
                .build();

        AttendanceAdjustment saved = adjustmentRepository.save(adjustment);

        // Reporting Person කෙනෙක් නැත්නම්, කෙලින්ම Attendance එකට දාන්න
        if (currentApprover == null) {
            createAttendanceRecord(saved);
        }

        return mapToResponse(saved);
    }

    @Transactional
    public AdjustmentResponse approveAdjustment(Long id, String status) {
        AttendanceAdjustment adjustment = adjustmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Adjustment request not found"));

        if ("REJECTED".equalsIgnoreCase(status)) {
            adjustment.setStatus("REJECTED");
        } else if ("APPROVED".equalsIgnoreCase(status)) {
            Employee currentApprover = adjustment.getCurrentApprover();

            // දැන් ඉන්න Approver ගේ Level එක හොයාගන්නවා
            int currentLevel = adjustment.getEmployee().getReportingPersons().stream()
                    .filter(erp -> erp.getReportingPerson().getId().equals(currentApprover.getId()))
                    .map(EmployeeReportingPerson::getApprovalLevel)
                    .findFirst().orElse(0);

            // ඊළඟ Level එකේ කෙනා ඉන්නවද බලනවා
            Employee nextApprover = adjustment.getEmployee().getReportingPersons().stream()
                    .filter(erp -> erp.getApprovalLevel() == currentLevel + 1)
                    .map(EmployeeReportingPerson::getReportingPerson)
                    .findFirst().orElse(null);

            if (nextApprover != null) {
                adjustment.setCurrentApprover(nextApprover);
                adjustment.setStatus("PENDING");
            } else {
                adjustment.setStatus("APPROVED");
                adjustment.setCurrentApprover(null);
                // අන්තිමට Approve වුණාම Attendance එකට දාන්න
                createAttendanceRecord(adjustment);
            }
        }

        return mapToResponse(adjustmentRepository.save(adjustment));
    }

    private void createAttendanceRecord(AttendanceAdjustment adjustment) {
        Employee emp = adjustment.getEmployee();
        Attendance attendance = Attendance.builder()
                .employee(emp)
                .branch(emp.getBranch())
                .punchTime(adjustment.getPunchTime())
                .punchType(adjustment.getPunchType())
                .latitude(emp.getBranch() != null ? emp.getBranch().getLatitude() : null)
                .longitude(emp.getBranch() != null ? emp.getBranch().getLongitude() : null)
                .distanceFromBranch(0.0) // Manual adjustment නිසා දුර 0
                .status("VALID") // Approve වුණු නිසා Valid
                .reason("Manual Adjustment: " + adjustment.getReason())
                .build();
        attendanceRepository.save(attendance);
    }

    @Transactional(readOnly = true)
    public List<AdjustmentResponse> getMyAdjustments(Long employeeId) {
        return adjustmentRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId)
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<AdjustmentResponse> getMyApprovals(Long employeeId) {
        return adjustmentRepository.findAll().stream()
                .filter(a -> a.getCurrentApprover() != null
                        && a.getCurrentApprover().getId().equals(employeeId)
                        && "PENDING".equals(a.getStatus()))
                .map(this::mapToResponse).toList();
    }

    private AdjustmentResponse mapToResponse(AttendanceAdjustment a) {
        return new AdjustmentResponse(
                a.getId(),
                a.getEmployee().getFirstName() + " " + a.getEmployee().getLastName(),
                a.getEmployee().getEmpNo(),
                a.getPunchTime(),
                a.getPunchType(),
                a.getReason(),
                a.getStatus(),
                a.getCurrentApprover() != null ? a.getCurrentApprover().getFirstName() + " " + a.getCurrentApprover().getLastName() : null,
                a.getCreatedAt()
        );
    }
}