package com.acme.hrm.employee.web;

import com.acme.hrm.employee.dto.EmployeeMovementRequest;
import com.acme.hrm.employee.dto.EmployeeMovementResponse;
import com.acme.hrm.employee.service.EmployeeMovementService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class EmployeeMovementController {

    private final EmployeeMovementService movementService;

    @GetMapping("/employees/{id}/movements")
    public List<EmployeeMovementResponse> getByEmployee(@PathVariable Long id) {
        return movementService.getByEmployee(id);
    }

    @PostMapping("/employees/{id}/movements")
    public EmployeeMovementResponse create(@PathVariable Long id,
                                           @RequestBody EmployeeMovementRequest request) {
        return movementService.create(id, request);
    }

    @GetMapping("/movements/my")
    public List<EmployeeMovementResponse> getMyMovements() {
        return movementService.getMyMovements();
    }

    @GetMapping("/movements/pending")
    public List<EmployeeMovementResponse> getPending() {
        return movementService.getPendingForApproval();
    }

    @GetMapping("/movements")
    public List<EmployeeMovementResponse> getAll() {
        return movementService.getAllMovements();
    }

    @PutMapping("/movements/{id}/approve")
    public EmployeeMovementResponse approve(@PathVariable Long id) {
        return movementService.approve(id);
    }

    @PutMapping("/movements/{id}/reject")
    public EmployeeMovementResponse reject(@PathVariable Long id,
                                           @RequestBody Map<String, String> payload) {
        return movementService.reject(id, payload.get("reason"));
    }

    @PutMapping("/movements/{id}/apply")
    public EmployeeMovementResponse apply(@PathVariable Long id) {
        return movementService.apply(id);
    }

    @DeleteMapping("/movements/{id}")
    public void cancel(@PathVariable Long id) {
        movementService.cancel(id);
    }
}