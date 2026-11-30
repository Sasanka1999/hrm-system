package com.acme.hrm.employee.dto;

public record SkillDto(
        String skillName,
        String proficiency,
        Integer yearsOfExperience
) {}