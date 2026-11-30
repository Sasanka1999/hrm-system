package com.acme.hrm.security.dto;

import jakarta.validation.constraints.NotBlank;

public record ResetPasswordRequest(
        @NotBlank(message = "Email is required") String email,
        @NotBlank(message = "OTP is required") String otp,
        @NotBlank(message = "New Password is required") String newPassword
) {}