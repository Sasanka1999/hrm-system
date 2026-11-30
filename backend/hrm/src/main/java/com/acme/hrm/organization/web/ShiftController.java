package com.acme.hrm.organization.web;

import com.acme.hrm.organization.dto.ShiftRequest;
import com.acme.hrm.organization.dto.ShiftResponse;
import com.acme.hrm.organization.service.ShiftService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/organization/shifts")
@RequiredArgsConstructor
public class ShiftController {

    private final ShiftService shiftService;

    @GetMapping
    public List<ShiftResponse> getAll() {
        return shiftService.getAll();
    }

    @GetMapping("/company/{companyId}")
    public List<ShiftResponse> getByCompany(@PathVariable Long companyId) {
        return shiftService.getByCompany(companyId);
    }

    @GetMapping("/{id}")
    public ShiftResponse getById(@PathVariable Long id) {
        return shiftService.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ShiftResponse create(@Valid @RequestBody ShiftRequest request) {
        return shiftService.create(request);
    }

    @PutMapping("/{id}")
    public ShiftResponse update(@PathVariable Long id, @Valid @RequestBody ShiftRequest request) {
        return shiftService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        shiftService.delete(id);
    }
}