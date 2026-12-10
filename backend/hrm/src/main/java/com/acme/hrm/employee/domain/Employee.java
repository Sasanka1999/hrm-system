package com.acme.hrm.employee.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.organization.domain.*;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "employees")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Employee extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "branch_id")
    private Branch branch;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shift_id")
    private Shift shift;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "designation_id")
    private Designation designation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "grade_id")
    private Grade grade;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_type_id")
    private EmployeeType employeeType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employment_status_id")
    private EmploymentStatus employmentStatus;

    // 🆕 New Fields for Daily Wage Management
    @Enumerated(EnumType.STRING)
    @Column(name = "salary_type", length = 20, nullable = false)
    @Builder.Default
    private SalaryType salaryType = SalaryType.MONTHLY;

    @Column(name = "daily_rate", precision = 10, scale = 2)
    private BigDecimal dailyRate;

    @Column(name = "daily_transport_allowance", precision = 10, scale = 2)
    private BigDecimal dailyTransportAllowance;

    @Column(name = "probation_end_date")
    private LocalDate probationEndDate;

    @Builder.Default
    @Column(name = "probation_extended")
    private boolean probationExtended = false;

    @Column(name = "emp_no", nullable = false, length = 30)
    private String empNo;

    @Column(name = "first_name", nullable = false, length = 80)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 80)
    private String lastName;

    @Column(name = "title", length = 20)
    private String title;

    @Column(name = "full_name", length = 200)
    private String fullName;

    @Column(length = 150)
    private String email;

    @Column(length = 30)
    private String mobile;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "date_of_joining")
    private LocalDate dateOfJoining;

    @Column(name = "employment_type", nullable = false, length = 30)
    @Builder.Default
    private String employmentType = "FULL_TIME";

    @Column(name = "photo_url", length = 255)
    private String photoUrl;

    @Column(name = "nic", length = 20)
    private String nic;

    @Column(name = "address_line1", length = 255)
    private String addressLine1;

    @Column(name = "address_line2", length = 255)
    private String addressLine2;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String district;

    @Column(length = 100)
    private String province;

    @Column(name = "postal_code", length = 20)
    private String postalCode;

    @Builder.Default
    @Column(length = 100)
    private String country = "Sri Lanka";

    @Column(name = "epf_no", length = 30)
    private String epfNo;

    @Column(name = "etf_no", length = 30)
    private String etfNo;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Gender gender;

    @Enumerated(EnumType.STRING)
    @Column(name = "marital_status", length = 30)
    private MaritalStatus maritalStatus;

    @Builder.Default
    @Column(length = 100)
    private String nationality = "Sri Lankan";

    @Column(length = 50)
    private String religion;

    @Column(length = 50)
    private String race;

    @Column(name = "blood_group", length = 10)
    private String bloodGroup;

    @Column(name = "total_experience_years")
    private Integer totalExperienceYears;

    @Column(name = "highest_education_level", length = 100)
    private String highestEducationLevel;

    @Column(name = "passport_no", length = 30)
    private String passportNo;

    @Column(name = "passport_expiry")
    private LocalDate passportExpiry;

    @Column(name = "driving_license_no", length = 30)
    private String drivingLicenseNo;

    @Column(name = "driving_license_category", length = 20)
    private String drivingLicenseCategory;

    @OneToMany(mappedBy = "employee", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<EmployeeReportingPerson> reportingPersons = new ArrayList<>();

    @OneToMany(mappedBy = "employee", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<EmployeeBankDetail> bankDetails = new ArrayList<>();

    @OneToMany(mappedBy = "employee", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<EmployeeEmergencyContact> emergencyContacts = new ArrayList<>();

    @OneToMany(mappedBy = "employee", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<EmployeePreviousEmployment> previousEmployments = new ArrayList<>();

    @OneToMany(mappedBy = "employee", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<EmployeeSkill> skills = new ArrayList<>();

    @OneToMany(mappedBy = "employee", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<EmployeeLanguage> languages = new ArrayList<>();

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;
}