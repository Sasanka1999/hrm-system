package com.acme.hrm.security.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.util.Set;

public record UserRequest(
        Long companyId, // 🆕 මෙතන @NotNull එක අයින් කළා
        Long employeeId,

        @NotBlank(message = "Username is required") String username,
        @NotBlank(message = "Email is required") @Email String email,
        String password,

        String firstName,
        String lastName,
        Set<Long> roleIds
) {}