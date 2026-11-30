package com.acme.hrm.payroll.web;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeReportingPerson;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.payroll.domain.OvertimeEntry;
import com.acme.hrm.payroll.repository.OvertimeEntryRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/overtime")
@RequiredArgsConstructor
public class OvertimeController {

    private final OvertimeEntryRepository otRepo;
    private final EmployeeRepository employeeRepository;

    // 1. Get Employee's OT History
    @GetMapping("/employee/{id}")
    public List<OvertimeEntry> getByEmployee(@PathVariable Long id) {
        return otRepo.findByEmployeeIdOrderByPeriodYearDescPeriodMonthDesc(id);
    }

    // 2. Submit OT (by HR or Employee)
    @PostMapping("/employee/{id}")
    public OvertimeEntry saveOt(@PathVariable Long id, @RequestBody OvertimeEntry req) {
        Employee emp = employeeRepository.findById(id).orElseThrow();

        OvertimeEntry entry = otRepo.findByEmployeeIdAndPeriodYearAndPeriodMonth(id, req.getPeriodYear(), req.getPeriodMonth())
                .orElseGet(() -> OvertimeEntry.builder()
                        .employee(emp)
                        .periodYear(req.getPeriodYear())
                        .periodMonth(req.getPeriodMonth())
                        .build());

        entry.setHours(req.getHours());
        entry.setStatus("PENDING");
        entry.setApprover(null);
        entry.setApproverComment(null);
        entry.setApprovedAt(null);

        // Auto-assign Level 1 Reporting Person as Approver
        Employee supervisor = emp.getReportingPersons().stream()
                .filter(rp -> rp.getApprovalLevel() == 1)
                .map(EmployeeReportingPerson::getReportingPerson)
                .findFirst().orElse(null);

        if (supervisor != null) {
            entry.setApprover(supervisor);
        }

        return otRepo.save(entry);
    }

    // 3. Get My Pending Approvals (for Supervisor)
    @GetMapping("/my-approvals")
    public List<OvertimeEntry> getMyApprovals() {
        Long empId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (empId == null) return List.of();
        return otRepo.findByApproverIdAndStatusOrderByCreatedAtDesc(empId, "PENDING");
    }

    // 4. Approve / Reject
    @PutMapping("/{id}/action")
    public OvertimeEntry action(@PathVariable Long id, @RequestBody Map<String, String> body) {
        OvertimeEntry entry = otRepo.findById(id).orElseThrow();
        String action = body.get("status"); // "APPROVED" or "REJECTED"
        String comment = body.get("comment");

        entry.setStatus(action);
        entry.setApproverComment(comment);
        entry.setApprovedAt(LocalDateTime.now());

        return otRepo.save(entry);
    }
}