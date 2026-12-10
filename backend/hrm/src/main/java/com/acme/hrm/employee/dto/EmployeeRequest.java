package com.acme.hrm.employee.dto;

import com.acme.hrm.employee.domain.SalaryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record EmployeeRequest(
        @NotNull(message = "Company is required") Long companyId,
        Long branchId,
        Long shiftId,
        Long departmentId,
        Long designationId,
        Long gradeId,

        Long employeeTypeId,
        Long employmentStatusId,
        LocalDate probationEndDate,
        Boolean probationExtended,

        List<Long> reportingPersonIds,
        List<BankDetailDto> bankDetails,
        List<EmergencyContactDto> emergencyContacts,
        List<PreviousEmploymentDto> previousEmployments,
        List<SkillDto> skills,
        List<LanguageDto> languages,

        @NotBlank(message = "Employee Number is required") String empNo,
        @NotBlank(message = "First Name is required") String firstName,
        @NotBlank(message = "Last Name is required") String lastName,
        String title,
        String fullName,

        String email,
        String mobile,
        LocalDate dateOfBirth,
        LocalDate dateOfJoining,
        String employmentType,
        String photoUrl,
        String nic,
        String addressLine1,
        String addressLine2,
        String city,
        String district,
        String province,
        String postalCode,
        String country,

        String epfNo,
        String etfNo,
        String gender,
        String maritalStatus,
        String nationality,
        String religion,
        String race,
        String bloodGroup,

        Integer totalExperienceYears,
        String highestEducationLevel,

        String passportNo,
        LocalDate passportExpiry,
        String drivingLicenseNo,
        String drivingLicenseCategory,

        // 🆕 New Fields for Daily Wage Management
        SalaryType salaryType,
        BigDecimal dailyRate,
        BigDecimal dailyTransportAllowance
) {}