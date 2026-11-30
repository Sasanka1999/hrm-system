package com.acme.hrm.security.dto;

import java.util.Map;
import java.util.Set;

public record AuthResponse(
        String token,
        String username,
        String email,
        Set<String> roles,
        Map<String, MenuPermission> permissions,
        Long employeeId,
        String firstName, // 🆕
        String lastName,  // 🆕
        String fullName,   // 🆕
        Double branchLatitude,
        Double branchLongitude,
        Integer geofenceRadius
) {}