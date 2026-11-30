package com.acme.hrm.profile.dto;

import com.acme.hrm.employee.dto.EmergencyContactDto;

import java.util.List;

public record ProfileSelfUpdateDto(
        String mobile,
        String email,
        List<EmergencyContactDto> emergencyContacts,
        String photoUrl
) {}