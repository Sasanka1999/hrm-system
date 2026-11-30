package com.acme.hrm.payroll.web;

import com.acme.hrm.payroll.dto.SalaryStructureRequest;
import com.acme.hrm.payroll.dto.SalaryStructureResponse;
import com.acme.hrm.payroll.repository.EmployeeAllowanceRepository;
import com.acme.hrm.payroll.service.SalaryStructureService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/salary-structures")
@RequiredArgsConstructor
public class SalaryStructureController {

    private final SalaryStructureService structureService;

    // 🆕 අලුතෙන් එකතු කළ Repository එක
    private final EmployeeAllowanceRepository allowanceRepo;

    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<SalaryStructureResponse> getByEmployee(@PathVariable Long employeeId) {
        return ResponseEntity.ok(structureService.getByEmployee(employeeId));
    }

    @GetMapping("/me")
    public ResponseEntity<SalaryStructureResponse> getMySalary() {
        return ResponseEntity.ok(structureService.getMySalary());
    }

    @PutMapping("/employee/{employeeId}")
    public ResponseEntity<SalaryStructureResponse> save(
            @PathVariable Long employeeId,
            @RequestBody SalaryStructureRequest request) {
        return ResponseEntity.ok(structureService.save(employeeId, request));
    }

    @DeleteMapping("/employee/{employeeId}")
    public ResponseEntity<Void> delete(@PathVariable Long employeeId) {
        structureService.delete(employeeId);
        return ResponseEntity.noContent().build();
    }

    // 🆕 Allowance Names Suggest කරන Endpoint එක
    @GetMapping("/allowances/suggestions")
    public ResponseEntity<List<String>> getAllowanceSuggestions() {
        return ResponseEntity.ok(allowanceRepo.findDistinctAllowanceNames());
    }
}