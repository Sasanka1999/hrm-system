package com.acme.hrm.security.dto;

import java.util.List;

public record UserResponse(
        Long id,
        Long companyId,
        String companyName,
        Long employeeId,
        String employeeName,
        String username,
        String email,
        String firstName,
        String lastName,
        String status,
        List<String> roles,               // List එකක් වෙන්න ඕනේ
        List<Long> accessibleCompanyIds   // 🆕 මේක අනිවාර්යයෙන් තියෙන්න ඕනේ
) {}