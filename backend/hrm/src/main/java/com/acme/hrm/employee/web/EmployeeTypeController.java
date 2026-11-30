package com.acme.hrm.employee.web;

import com.acme.hrm.employee.domain.EmployeeType;
import com.acme.hrm.employee.repository.EmployeeTypeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/employee-types")
@RequiredArgsConstructor
public class EmployeeTypeController {

    private final EmployeeTypeRepository repository;

    @GetMapping
    public ResponseEntity<List<EmployeeType>> getAll() {
        return ResponseEntity.ok(repository.findAll());
    }
}