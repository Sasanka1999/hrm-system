package com.acme.hrm.security.web;

import com.acme.hrm.security.dto.UserRequest;
import com.acme.hrm.security.dto.UserResponse;
import com.acme.hrm.security.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public List<UserResponse> getAll() {
        return userService.getAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(@Valid @RequestBody UserRequest request) {
        return userService.create(request);
    }

    @PutMapping("/{id}")
    public UserResponse update(@PathVariable Long id, @Valid @RequestBody UserRequest request) {
        return userService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        userService.delete(id);
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<?> resetUserPassword(@PathVariable Long id) {
        userService.sendPasswordReset(id);
        return ResponseEntity.ok(Map.of("message", "Password reset email sent successfully"));
    }

    // 🆕 Update Company Access Endpoint
    @PutMapping("/{id}/company-access")
    public ResponseEntity<?> updateCompanyAccess(@PathVariable Long id, @RequestBody List<Long> companyIds) {
        userService.updateCompanyAccess(id, companyIds);
        return ResponseEntity.ok(Map.of("message", "Company access updated successfully"));
    }
}