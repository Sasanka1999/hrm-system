package com.acme.hrm.employee.dto;

import java.util.List;

public record EmployeeAnalyticsResponse(
        int totalEmployees,
        int maleCount,
        int femaleCount,
        int avgAge,
        int retirementRisk,
        List<NameCount> genderDistribution,
        List<NameCount> ageDistribution,
        List<NameCount> educationDistribution,
        List<NameCount> employmentTypeDistribution,
        List<NameCount> retirementForecast,
        List<DeptStats> departmentBreakdown,

        // 🆕 New Fields
        List<NameCount> topSkills,
        List<NameCount> languageDistribution,
        List<NameCount> branchDistribution
) {
    public record NameCount(String name, int value) {}

    public record DeptStats(
            String name,
            int count,
            int male,
            int female,
            int avgAge,
            int avgExperience
    ) {}
}