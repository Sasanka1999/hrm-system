package com.acme.hrm.employee.web;

import com.acme.hrm.employee.domain.EmploymentStatus;
import com.acme.hrm.employee.repository.EmploymentStatusRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/employment-statuses")
@RequiredArgsConstructor
public class EmploymentStatusController {

    private final EmploymentStatusRepository repository;

    @GetMapping
    public ResponseEntity<List<EmploymentStatus>> getAll() {
        return ResponseEntity.ok(repository.findAll());
    }
}