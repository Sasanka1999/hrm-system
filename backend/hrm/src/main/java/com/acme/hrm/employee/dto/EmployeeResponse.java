package com.acme.hrm.employee.dto;

import com.acme.hrm.employee.domain.SalaryType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record EmployeeResponse(
        Long id, // 1
        Long companyId, String companyName, // 3
        Long branchId, String branchName, // 5
        Long departmentId, String departmentName, // 7
        Long designationId, String designationName, // 9
        Long gradeId, String gradeName, // 11
        List<ReportingPersonDto> reportingPersons, // 12
        List<BankDetailDto> bankDetails, // 13
        List<EmergencyContactDto> emergencyContacts, // 14
        List<PreviousEmploymentDto> previousEmployments, // 15
        List<SkillDto> skills, // 16
        List<LanguageDto> languages, // 17
        String empNo, // 18
        String firstName, // 19
        String lastName, // 20
        String title, // 21
        String fullName, // 22
        String email, // 22
        String mobile, // 23
        LocalDate dateOfBirth, // 24
        LocalDate dateOfJoining, // 25
        String employmentType, // 26
        String photoUrl, // 27
        String nic, // 28
        boolean active, // 29
        String employmentStatus, // 30
        String addressLine1, // 31
        String addressLine2, // 32
        String city, // 33
        String epfNo, // 34
        String etfNo, // 35
        String gender, // 36
        String maritalStatus, // 37
        String nationality, // 38
        String religion, // 39
        String race, // 40
        String bloodGroup, // 41
        Integer totalExperienceYears, // 42
        String highestEducationLevel, // 43
        String passportNo, // 44
        LocalDate passportExpiry, // 45
        String drivingLicenseNo, // 46
        String drivingLicenseCategory, // 47
        Integer age, // 48
        String experienceAtCompany, // 49
        Integer yearsToRetirement, // 50
        Long shiftId, // 51
        String shiftCode, // 52
        String shiftName, // 53
        Long employeeTypeId, // 54
        String employeeTypeName, // 55
        Long employmentStatusId, // 56
        String employmentStatusName, // 57
        LocalDate probationEndDate, // 58
        boolean probationExtended, // 59

        // 🆕 New Fields for Daily Wage Management
        SalaryType salaryType, // 60
        BigDecimal dailyRate, // 61
        BigDecimal dailyTransportAllowance
) {}