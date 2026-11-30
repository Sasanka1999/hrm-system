package com.acme.hrm.organization.web;

import com.acme.hrm.organization.dto.DesignationRequest;
import com.acme.hrm.organization.dto.DesignationResponse;
import com.acme.hrm.organization.service.DesignationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/organization/designations")
@RequiredArgsConstructor
public class DesignationController {
    private final DesignationService designationService;

    @GetMapping
    public List<DesignationResponse> getAll() { return designationService.getAll(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DesignationResponse create(@Valid @RequestBody DesignationRequest request) {
        return designationService.create(request);
    }

    @PutMapping("/{id}")
    public DesignationResponse update(@PathVariable Long id, @Valid @RequestBody DesignationRequest request) {
        return designationService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        designationService.delete(id);
    }
}