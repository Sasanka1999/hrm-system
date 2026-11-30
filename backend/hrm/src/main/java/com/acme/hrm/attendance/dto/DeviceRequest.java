package com.acme.hrm.attendance.dto;

public record DeviceRequest(
        String serialNumber,
        String name,
        String location
) {}