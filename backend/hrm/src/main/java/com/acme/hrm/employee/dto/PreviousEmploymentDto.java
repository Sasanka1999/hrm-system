package com.acme.hrm.employee.dto;

import java.time.LocalDate;

public record PreviousEmploymentDto(
        String jobTitle,
        String companyName,
        LocalDate startDate,
        LocalDate endDate,
        String reasonForLeaving
) {}