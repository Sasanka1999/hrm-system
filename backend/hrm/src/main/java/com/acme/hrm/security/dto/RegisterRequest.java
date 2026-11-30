package com.acme.hrm.security.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RegisterRequest(
        @NotNull(message = "Company ID is required") Long companyId,
        @NotBlank(message = "Username is required") String username,
        @NotBlank(message = "Email is required") @Email String email,
        @NotBlank(message = "Password is required") String password,
        String firstName,
        String lastName,
        String roleCode // උදා: "ADMIN" හෝ "HR_EXECUTIVE"
) {}