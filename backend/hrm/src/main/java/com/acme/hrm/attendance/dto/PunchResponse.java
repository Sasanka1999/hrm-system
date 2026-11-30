package com.acme.hrm.attendance.dto;

public record PunchResponse(
        String status,       // SUCCESS හෝ OUT_OF_FENCE
        String message,
        double distance,     // මීටර් වලින්
        String punchType,
        String time
) {}