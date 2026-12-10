package com.acme.hrm.employee.service;

import com.acme.hrm.common.service.AuditLogService;
import com.acme.hrm.common.service.EmailService;
import com.acme.hrm.employee.domain.*;
import com.acme.hrm.employee.dto.*;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.employee.repository.PendingEmployeeReportingPersonRepository;
import com.acme.hrm.employee.repository.EmployeeTypeRepository;
import com.acme.hrm.employee.repository.EmploymentStatusRepository;
import com.acme.hrm.leave.service.LeaveBalanceService;
import com.acme.hrm.organization.domain.*;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.*;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.payroll.dto.SalaryStructureRequest;
import com.acme.hrm.payroll.service.SalaryStructureService;
import com.acme.hrm.security.domain.PasswordReset;
import com.acme.hrm.security.domain.Role;
import com.acme.hrm.security.domain.User;
import com.acme.hrm.security.domain.UserStatus;
import com.acme.hrm.security.repository.PasswordResetRepository;
import com.acme.hrm.security.repository.RoleRepository;
import com.acme.hrm.security.repository.UserRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import com.acme.hrm.employee.dto.EmployeeBasicDto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.ss.usermodel.DateUtil;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final PendingEmployeeReportingPersonRepository pendingReportingRepository;
    private final CompanyRepository companyRepository;
    private final BranchRepository branchRepository;
    private final ShiftRepository shiftRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final GradeRepository gradeRepository;

    private final EmployeeTypeRepository employeeTypeRepository;
    private final EmploymentStatusRepository employmentStatusRepository;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    private final LeaveBalanceService leaveBalanceService;
    private final CompanyService companyService;
    private final AuditLogService auditLogService;

    private final EmailService emailService;
    private final PasswordResetRepository passwordResetRepository;

    private final SalaryStructureService salaryStructureService;
    private final PlatformTransactionManager transactionManager;

    // Ã°Å¸â€ â€¢ Full Name Ã Â·Æ’Ã Â·â€ž Resign Date Ã Â¶â€˜Ã Â¶Å¡Ã Â¶Â­Ã Â·â€ Ã Â¶Å¡Ã Â·â€¦Ã Â·Â
    private static final String[] TEMPLATE_HEADERS = {
            "Emp No *", "First Name *", "Last Name *", "Employee Title", "Full Name", "Email", "Mobile", "NIC",
            "Date of Birth (YYYY-MM-DD)", "Date of Joining (YYYY-MM-DD)", "Resign Date (YYYY-MM-DD)", // Ã°Å¸â€ â€¢ Resign Date
            "Gender (MALE/FEMALE/OTHER)", "Marital Status (SINGLE/MARRIED/DIVORCED/WIDOWED)",
            "Nationality", "Religion", "Race", "Blood Group",
            "Employment Type (FULL_TIME/PART_TIME/CONTRACT)",
            "Address Line 1", "Address Line 2", "City", "EPF No", "ETF No",
            "Branch Name", "Department Name", "Designation Name", "Grade Name",
            "Shift Code",
            "Total Experience (Years)", "Highest Education Level", "Passport No",
            "Passport Expiry (YYYY-MM-DD)", "Driving License No", "Driving License Category",
            "Bank Name", "Bank Branch", "Bank Account No", "Bank Account Holder",
            "Emergency Contact Name", "Emergency Contact Relationship",
            "Emergency Contact Phone", "Emergency Contact Address",
            "District", "Province", "Postal Code", "Country",
            "Basic Salary (LKR)", "Reporting Person Emp No 1",
            "Reporting Person Emp No 2", "Reporting Person Emp No 3"
    };

    private void sendWelcomeEmailWithResetLink(User user, String tempPassword) {
        try {
            passwordResetRepository.findByUser(user).ifPresent(passwordResetRepository::delete);

            String token = UUID.randomUUID().toString().substring(0, 8).toUpperCase();

            PasswordReset reset = PasswordReset.builder()
                    .user(user)
                    .otp(token)
                    .expiryDate(LocalDateTime.now().plusHours(24))
                    .used(false)
                    .build();
            passwordResetRepository.save(reset);

            String resetUrl = "https://hrm.monikgroup.lk/reset-password?token=" + token;

            String companyName = user.getCompany() != null
                    && user.getCompany().getName() != null
                    && !user.getCompany().getName().isBlank()
                    ? user.getCompany().getName()
                    : "Monik Group of Companies";

            String subject = companyName + " - Welcome / Account Created";

            String body = "Dear " + user.getFirstName() + ",\n\n" +
                    "Welcome to " + companyName + "!\n\n" +
                    "Your employee account has been created successfully.\n\n" +
                    "Here are your login details:\n" +
                    "Username: " + user.getUsername() + "\n" +
                    "Temporary Password: " + tempPassword + "\n\n" +
                    "For security reasons, please use the link below to set your own password:\n" +
                    resetUrl + "\n\n" +
                    "This link will expire in 24 hours.\n\n" +
                    "Thank you,\n" + companyName + " HR Team";

            emailService.sendEmail(
                    user.getEmail(),
                    subject,
                    body,
                    companyName
            );
            System.out.println("Welcome email sent to: " + user.getEmail());

        } catch (Exception e) {
            System.err.println("Failed to send welcome email: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getAll() {
        if (SecurityUtils.isSuperAdmin()) {
            return employeeRepository.findAll().stream()
                    .filter(e -> !e.isDeleted())
                    .map(this::mapToResponse).toList();
        }
        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());
        return employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted())
                .filter(e -> e.getCompany() != null && allowedCompanyIds.contains(e.getCompany().getId()))
                .map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public EmployeeResponse getById(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found"));
        return mapToResponse(employee);
    }

    @Transactional
    public EmployeeResponse create(EmployeeRequest request) {
        if (employeeRepository.existsByEmpNoAndCompanyId(request.empNo(), request.companyId())) {
            throw new RuntimeException("Employee Number already exists in this company");
        }
        Employee employee = new Employee();
        mapToEntity(employee, request);
        Employee savedEmployee = employeeRepository.save(employee);

        if (request.email() != null && !request.email().isEmpty()) {
            if (!userRepository.existsByUsername(request.empNo())) {
                if (userRepository.existsByEmail(request.email())) {
                    System.err.println("Warning: Email " + request.email() + " already exists. User account not created.");
                } else {
                    Role employeeRole = roleRepository.findByCode("EMPLOYEE")
                            .orElseThrow(() -> new RuntimeException("EMPLOYEE role not found"));

                    String tempPassword = "Welcome@123";

                    User user = User.builder()
                            .company(savedEmployee.getCompany())
                            .employeeId(savedEmployee.getId())
                            .username(request.empNo())
                            .email(request.email())
                            .firstName(request.firstName())
                            .lastName(request.lastName())
                            .passwordHash(passwordEncoder.encode(tempPassword))
                            .status(UserStatus.ACTIVE)
                            .mustChangePassword(true)
                            .build();
                    user.getRoles().add(employeeRole);

                    user = userRepository.save(user);

                    sendWelcomeEmailWithResetLink(user, tempPassword);
                }
            }
        }

        int currentYear = LocalDate.now().getYear();
        leaveBalanceService.ensureBalancesGenerated(savedEmployee, currentYear);

        auditLogService.log("CREATE", "Employee", savedEmployee.getId(),
                null,
                "Created: " + savedEmployee.getEmpNo() + " - " + savedEmployee.getFirstName() + " " + savedEmployee.getLastName());

        return mapToResponse(savedEmployee);
    }

    @Transactional
    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        String oldEmpNo = employee.getEmpNo();
        employee.getReportingPersons().clear();
        employeeRepository.saveAndFlush(employee);

        mapToEntity(employee, request);
        Employee updated = employeeRepository.save(employee);

        userRepository.findByEmployeeId(updated.getId()).ifPresent(user -> {
            if (updated.getEmail() != null && !updated.getEmail().equals(user.getEmail())) {
                if (userRepository.existsByEmail(updated.getEmail())) {
                    throw new RuntimeException("Cannot sync email. The email '" + updated.getEmail() + "' is already used by another user account.");
                }
            }
            user.setUsername(updated.getEmpNo());
            user.setEmail(updated.getEmail());
            user.setFirstName(updated.getFirstName());
            user.setLastName(updated.getLastName());
            if (updated.getCompany() != null) {
                user.setCompany(updated.getCompany());
            }
            userRepository.save(user);
        });

        if (!oldEmpNo.equals(updated.getEmpNo())) {
            userRepository.findByUsername(oldEmpNo).ifPresent(user -> {
                user.setUsername(updated.getEmpNo());
                userRepository.save(user);
            });
        }

        auditLogService.log("UPDATE", "Employee", updated.getId(),
                "Updated profile details",
                "Updated: " + updated.getEmpNo() + " - " + updated.getFirstName() + " " + updated.getLastName());

        return mapToResponse(updated);
    }

    @Transactional
    public void delete(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        employee.setDeleted(true);
        employee.setEmpNo(employee.getEmpNo() + "_deleted_" + System.currentTimeMillis());
        if (employee.getEmail() != null) {
            employee.setEmail("deleted_" + System.currentTimeMillis() + "_" + employee.getEmail());
        }
        employeeRepository.save(employee);

        userRepository.findByEmployeeId(id).ifPresent(user -> {
            user.setDeleted(true);
            user.setUsername(user.getUsername() + "_deleted_" + System.currentTimeMillis());
            user.setEmail("deleted_" + System.currentTimeMillis() + "_" + user.getEmail());
            userRepository.save(user);
        });

        auditLogService.log("DELETE", "Employee", employee.getId(),
                "Active: " + employee.getEmpNo(),
                "Deleted: " + employee.getEmpNo() + " - " + employee.getFirstName() + " " + employee.getLastName());
    }

    @Transactional
    public EmployeeResponse resignEmployee(Long employeeId, String reason, LocalDate lastWorkingDate) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        EmploymentStatus resignedStatus = employmentStatusRepository.findByName("Resigned")
                .orElseThrow(() -> new RuntimeException("Employment Status 'Resigned' not found in database"));

        if (employee.getEmploymentStatus() != null && "Resigned".equalsIgnoreCase(employee.getEmploymentStatus().getName())) {
            throw new RuntimeException("Employee is already resigned.");
        }
        String oldStatus = employee.getEmploymentStatus() != null ? employee.getEmploymentStatus().getName() : "ACTIVE";

        employee.setEmploymentStatus(resignedStatus);
        employee.setActive(false);
        employeeRepository.save(employee);

        userRepository.findByEmployeeId(employeeId).ifPresent(user -> {
            user.setDeleted(true);
            userRepository.save(user);
        });

        try {
            auditLogService.log("RESIGN", "Employee", employee.getId(),
                    "Status: " + oldStatus,
                    "Resigned: " + employee.getEmpNo() + " - " + employee.getFirstName() + " " + employee.getLastName() + ". Reason: " + reason);
        } catch (Exception e) {
            System.err.println("Audit Log Failed but Resignation successful: " + e.getMessage());
        }

        return mapToResponse(employee);
    }

    @Transactional
    public EmployeeResponse rejoinEmployee(Long employeeId) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        EmploymentStatus activeStatus = employmentStatusRepository.findByName("Active")
                .orElseThrow(() -> new RuntimeException("Employment Status 'Active' not found in database"));

        if (employee.getEmploymentStatus() == null || !"Resigned".equalsIgnoreCase(employee.getEmploymentStatus().getName())) {
            throw new RuntimeException("Employee is not resigned. Cannot rejoin.");
        }
        String oldStatus = employee.getEmploymentStatus().getName();

        employee.setEmploymentStatus(activeStatus);
        employee.setActive(true);
        employeeRepository.save(employee);

        userRepository.findByEmployeeId(employeeId).ifPresent(user -> {
            user.setDeleted(false);
            userRepository.save(user);
        });

        try {
            auditLogService.log("REJOIN", "Employee", employee.getId(),
                    "Status: " + oldStatus,
                    "Rejoined: " + employee.getEmpNo() + " - " + employee.getFirstName() + " " + employee.getLastName());
        } catch (Exception e) {
            System.err.println("Audit Log Failed but Rejoin successful: " + e.getMessage());
        }

        return mapToResponse(employee);
    }

    @Transactional
    public String syncAllUsers() {
        List<Employee> employees = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.getEmail() != null && !e.getEmail().isEmpty())
                .toList();

        Role employeeRole = roleRepository.findByCode("EMPLOYEE")
                .orElseThrow(() -> new RuntimeException("EMPLOYEE role not found"));

        int createdCount = 0, updatedCount = 0, skippedCount = 0;

        for (Employee emp : employees) {
            Optional<User> existingUser = userRepository.findByEmployeeId(emp.getId());

            if (existingUser.isEmpty()) {
                if (userRepository.existsByEmail(emp.getEmail())) {
                    skippedCount++;
                    continue;
                }

                String tempPassword = "Welcome@123";

                User newUser = User.builder()
                        .company(emp.getCompany())
                        .employeeId(emp.getId())
                        .username(emp.getEmpNo())
                        .email(emp.getEmail())
                        .firstName(emp.getFirstName())
                        .lastName(emp.getLastName())
                        .passwordHash(passwordEncoder.encode(tempPassword))
                        .status(UserStatus.ACTIVE)
                        .mustChangePassword(true)
                        .build();
                newUser.getRoles().add(employeeRole);
                newUser = userRepository.save(newUser);

                sendWelcomeEmailWithResetLink(newUser, tempPassword);

                createdCount++;
            } else {
                User user = existingUser.get();
                boolean isChanged = false;
                if (!emp.getEmail().equals(user.getEmail())) { user.setEmail(emp.getEmail()); isChanged = true; }
                if (!emp.getFirstName().equals(user.getFirstName())) { user.setFirstName(emp.getFirstName()); isChanged = true; }
                if (!emp.getLastName().equals(user.getLastName())) { user.setLastName(emp.getLastName()); isChanged = true; }
                if (isChanged) { userRepository.save(user); updatedCount++; }
            }
        }
        return "Sync Complete! Created: " + createdCount + ", Updated: " + updatedCount + ", Skipped (Duplicate Email): " + skippedCount;
    }

    private void mapToEntity(Employee employee, EmployeeRequest request) {
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));
        employee.setCompany(company);

        employee.setBranch(request.branchId() != null ? branchRepository.findById(request.branchId()).orElse(null) : null);
        employee.setShift(request.shiftId() != null ? shiftRepository.findById(request.shiftId()).orElse(null) : null);
        employee.setDepartment(request.departmentId() != null ? departmentRepository.findById(request.departmentId()).orElse(null) : null);
        employee.setDesignation(request.designationId() != null ? designationRepository.findById(request.designationId()).orElse(null) : null);
        employee.setGrade(request.gradeId() != null ? gradeRepository.findById(request.gradeId()).orElse(null) : null);

        employee.setEmployeeType(request.employeeTypeId() != null ? employeeTypeRepository.findById(request.employeeTypeId()).orElse(null) : null);
        employee.setEmploymentStatus(request.employmentStatusId() != null ? employmentStatusRepository.findById(request.employmentStatusId()).orElse(null) : null);
        employee.setProbationEndDate(request.probationEndDate());
        if (request.probationExtended() != null) {
            employee.setProbationExtended(request.probationExtended());
        }

        employee.getReportingPersons().clear();
        if (request.reportingPersonIds() != null && !request.reportingPersonIds().isEmpty()) {
            Set<Long> uniqueRpIds = new HashSet<>();
            int level = 1;
            for (Long rpId : request.reportingPersonIds()) {
                if (rpId != null && !uniqueRpIds.contains(rpId)) {
                    uniqueRpIds.add(rpId);
                    Employee rp = employeeRepository.findById(rpId)
                            .orElseThrow(() -> new RuntimeException("Reporting Person not found: " + rpId));
                    employee.getReportingPersons().add(EmployeeReportingPerson.builder()
                            .employee(employee).reportingPerson(rp).approvalLevel(level++).build());
                }
            }
        }

        employee.getBankDetails().clear();
        if (request.bankDetails() != null) {
            for (BankDetailDto bank : request.bankDetails()) {
                employee.getBankDetails().add(EmployeeBankDetail.builder()
                        .employee(employee).bankName(bank.bankName()).branchName(bank.branchName())
                        .accountNumber(bank.accountNumber()).accountHolderName(bank.accountHolderName()).build());
            }
        }

        employee.getEmergencyContacts().clear();
        if (request.emergencyContacts() != null) {
            for (EmergencyContactDto contact : request.emergencyContacts()) {
                employee.getEmergencyContacts().add(EmployeeEmergencyContact.builder()
                        .employee(employee).contactName(contact.contactName())
                        .relationship(contact.relationship()).phoneNumber(contact.phoneNumber())
                        .address(contact.address()).build());
            }
        }

        employee.getPreviousEmployments().clear();
        if (request.previousEmployments() != null) {
            for (PreviousEmploymentDto prev : request.previousEmployments()) {
                employee.getPreviousEmployments().add(EmployeePreviousEmployment.builder()
                        .employee(employee).jobTitle(prev.jobTitle()).companyName(prev.companyName())
                        .startDate(prev.startDate()).endDate(prev.endDate())
                        .reasonForLeaving(prev.reasonForLeaving()).build());
            }
        }

        employee.getSkills().clear();
        if (request.skills() != null) {
            for (SkillDto skill : request.skills()) {
                employee.getSkills().add(EmployeeSkill.builder()
                        .employee(employee).skillName(skill.skillName())
                        .proficiency(skill.proficiency() != null ? skill.proficiency() : "INTERMEDIATE")
                        .yearsOfExperience(skill.yearsOfExperience()).build());
            }
        }

        employee.getLanguages().clear();
        if (request.languages() != null) {
            for (LanguageDto lang : request.languages()) {
                employee.getLanguages().add(EmployeeLanguage.builder()
                        .employee(employee).language(lang.language())
                        .proficiency(lang.proficiency() != null ? lang.proficiency() : "INTERMEDIATE").build());
            }
        }

        employee.setEmpNo(request.empNo());
        employee.setFirstName(request.firstName());
        employee.setLastName(request.lastName());
        employee.setTitle(trimOrNull(request.title()));
        String fullName = request.fullName() != null && !request.fullName().isBlank()
                ? request.fullName().trim()
                : request.firstName().trim() + " " + request.lastName().trim();
        employee.setFullName(fullName);
        employee.setEmail(request.email());
        employee.setMobile(request.mobile());
        employee.setDateOfBirth(request.dateOfBirth());
        employee.setDateOfJoining(request.dateOfJoining());
        employee.setEmploymentType(request.employmentType() != null ? request.employmentType() : "FULL_TIME");
        employee.setPhotoUrl(request.photoUrl());
        employee.setNic(request.nic());
        employee.setAddressLine1(request.addressLine1());
        employee.setAddressLine2(request.addressLine2());
        employee.setCity(request.city());
        employee.setDistrict(request.district());
        employee.setProvince(request.province());
        employee.setPostalCode(request.postalCode());
        employee.setCountry(request.country() != null && !request.country().isBlank() ? request.country() : "Sri Lanka");

        employee.setEpfNo(request.epfNo());
        employee.setEtfNo(request.etfNo());

        if (request.gender() != null && !request.gender().isEmpty()) {
            employee.setGender(Gender.valueOf(request.gender()));
        } else {
            employee.setGender(null);
        }
        if (request.maritalStatus() != null && !request.maritalStatus().isEmpty()) {
            employee.setMaritalStatus(MaritalStatus.valueOf(request.maritalStatus()));
        } else {
            employee.setMaritalStatus(null);
        }
        employee.setNationality(request.nationality() != null ? request.nationality() : "Sri Lankan");
        employee.setReligion(request.religion());
        employee.setRace(request.race());
        employee.setBloodGroup(request.bloodGroup());

        employee.setTotalExperienceYears(request.totalExperienceYears());
        employee.setHighestEducationLevel(request.highestEducationLevel());

        employee.setPassportNo(request.passportNo());
        employee.setPassportExpiry(request.passportExpiry());
        employee.setDrivingLicenseNo(request.drivingLicenseNo());
        employee.setDrivingLicenseCategory(request.drivingLicenseCategory());

        employee.setSalaryType(request.salaryType() != null ? request.salaryType() : SalaryType.MONTHLY);
        employee.setDailyRate(request.dailyRate());
        employee.setDailyTransportAllowance(request.dailyTransportAllowance());
    }

    private EmployeeResponse mapToResponse(Employee e) {
        Integer age = null;
        Integer yearsToRetirement = null;
        if (e.getDateOfBirth() != null) {
            age = Period.between(e.getDateOfBirth(), LocalDate.now()).getYears();
            yearsToRetirement = Math.max(0, 60 - age);
        }

        String experienceAtCompany = "-";
        if (e.getDateOfJoining() != null) {
            Period p = Period.between(e.getDateOfJoining(), LocalDate.now());
            experienceAtCompany = p.getYears() + " years " + p.getMonths() + " months";
        }

        List<ReportingPersonDto> rpDtos = e.getReportingPersons().stream()
                .filter(erp -> erp.getReportingPerson() != null)
                .sorted(Comparator.comparing(EmployeeReportingPerson::getApprovalLevel, Comparator.nullsLast(Integer::compareTo)))
                .map(erp -> new ReportingPersonDto(
                        erp.getReportingPerson().getId(),
                        erp.getReportingPerson().getFirstName() + " " + erp.getReportingPerson().getLastName(),
                        erp.getApprovalLevel()
                )).toList();

        List<BankDetailDto> bankDtos = e.getBankDetails().stream()
                .map(b -> new BankDetailDto(b.getBankName(), b.getBranchName(), b.getAccountNumber(), b.getAccountHolderName())).toList();

        List<EmergencyContactDto> emergencyDtos = e.getEmergencyContacts().stream()
                .map(ec -> new EmergencyContactDto(ec.getContactName(), ec.getRelationship(), ec.getPhoneNumber(), ec.getAddress())).toList();

        List<PreviousEmploymentDto> prevDtos = e.getPreviousEmployments().stream()
                .map(p -> new PreviousEmploymentDto(p.getJobTitle(), p.getCompanyName(), p.getStartDate(), p.getEndDate(), p.getReasonForLeaving())).toList();

        List<SkillDto> skillDtos = e.getSkills().stream()
                .map(s -> new SkillDto(s.getSkillName(), s.getProficiency(), s.getYearsOfExperience())).toList();

        List<LanguageDto> langDtos = e.getLanguages().stream()
                .map(l -> new LanguageDto(l.getLanguage(), l.getProficiency())).toList();

        return new EmployeeResponse(
                e.getId(), // 1
                e.getCompany() != null ? e.getCompany().getId() : null, // 2
                e.getCompany() != null ? e.getCompany().getName() : "No Company", // 3
                e.getBranch() != null ? e.getBranch().getId() : null, // 4
                e.getBranch() != null ? e.getBranch().getName() : null, // 5
                e.getDepartment() != null ? e.getDepartment().getId() : null, // 6
                e.getDepartment() != null ? e.getDepartment().getName() : null, // 7
                e.getDesignation() != null ? e.getDesignation().getId() : null, // 8
                e.getDesignation() != null ? e.getDesignation().getName() : null, // 9
                e.getGrade() != null ? e.getGrade().getId() : null, // 10
                e.getGrade() != null ? e.getGrade().getName() : null, // 11
                rpDtos, // 12
                bankDtos, // 13
                emergencyDtos, // 14
                prevDtos, // 15
                skillDtos, // 16
                langDtos, // 17
                e.getEmpNo(), // 18
                e.getFirstName(), // 19
                e.getLastName(), // 20
                e.getTitle(), // 21
                e.getFullName(), // 22
                e.getEmail(), // 22
                e.getMobile(), // 23
                e.getDateOfBirth(), // 24
                e.getDateOfJoining(), // 25
                e.getEmploymentType(), // 26
                e.getPhotoUrl(), // 27
                e.getNic(), // 28
                e.isActive(), // 29
                e.getEmploymentStatus() != null ? e.getEmploymentStatus().getName() : "Active", // 30
                e.getAddressLine1(), // 31
                e.getAddressLine2(), // 32
                e.getCity(), // 33
                e.getEpfNo(), // 34
                e.getEtfNo(), // 35
                e.getGender() != null ? e.getGender().name() : null, // 36
                e.getMaritalStatus() != null ? e.getMaritalStatus().name() : null, // 37
                e.getNationality(), // 38
                e.getReligion(), // 39
                e.getRace(), // 40
                e.getBloodGroup(), // 41
                e.getTotalExperienceYears(), // 42
                e.getHighestEducationLevel(), // 43
                e.getPassportNo(), // 44
                e.getPassportExpiry(), // 45
                e.getDrivingLicenseNo(), // 46
                e.getDrivingLicenseCategory(), // 47
                age, // 48
                experienceAtCompany, // 49
                yearsToRetirement, // 50
                e.getShift() != null ? e.getShift().getId() : null, // 51
                e.getShift() != null ? e.getShift().getCode() : null, // 52
                e.getShift() != null ? e.getShift().getName() : null, // 53
                e.getEmployeeType() != null ? e.getEmployeeType().getId() : null, // 54
                e.getEmployeeType() != null ? e.getEmployeeType().getName() : null, // 55
                e.getEmploymentStatus() != null ? e.getEmploymentStatus().getId() : null, // 56
                e.getEmploymentStatus() != null ? e.getEmploymentStatus().getName() : null, // 57
                e.getProbationEndDate(), // 58
                e.isProbationExtended(), // 59
                e.getSalaryType(), // 60
                e.getDailyRate(),  // 61
                e.getDailyTransportAllowance()
        );
    }

    public BulkUploadResponse bulkUpload(Long companyId, MultipartFile file) throws IOException {
        if (companyId == null) throw new RuntimeException("Target company is required.");
        if (file == null || file.isEmpty()) throw new RuntimeException("Please upload a valid Excel file.");

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        if (!SecurityUtils.isSuperAdmin()) {
            boolean allowed = companyService.getAllCompanies().stream()
                    .anyMatch(c -> c.id().equals(companyId));
            if (!allowed) throw new RuntimeException("You do not have access to upload employees for this company.");
        }

        Map<String, Branch> branchMap = branchRepository.findAll().stream()
                .filter(b -> !b.isDeleted() && b.getCompany() != null && b.getCompany().getId().equals(companyId))
                .collect(Collectors.toMap(b -> b.getName().toLowerCase().trim(), b -> b, (a, b) -> a));

        Map<String, Shift> shiftMap = shiftRepository.findByCompanyIdAndDeletedFalseOrderByNameAsc(companyId).stream()
                .collect(Collectors.toMap(s -> s.getCode().toLowerCase().trim(), s -> s, (a, b) -> a));

        Map<String, Department> deptMap = departmentRepository.findAll().stream()
                .filter(d -> !d.isDeleted() && d.getCompany() != null && d.getCompany().getId().equals(companyId))
                .collect(Collectors.toMap(d -> d.getName().toLowerCase().trim(), d -> d, (a, b) -> a));
        Map<String, Designation> desigMap = designationRepository.findAll().stream()
                .filter(d -> !d.isDeleted() && d.getCompany() != null && d.getCompany().getId().equals(companyId))
                .collect(Collectors.toMap(d -> d.getName().toLowerCase().trim(), d -> d, (a, b) -> a));
        Map<String, Grade> gradeMap = gradeRepository.findAll().stream()
                .filter(g -> !g.isDeleted() && g.getCompany() != null && g.getCompany().getId().equals(companyId))
                .collect(Collectors.toMap(g -> g.getName().toLowerCase().trim(), g -> g, (a, b) -> a));
        Map<String, Employee> empNoMap = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.getCompany() != null && e.getCompany().getId().equals(companyId))
                .collect(Collectors.toMap(e -> e.getEmpNo().toLowerCase().trim(), e -> e, (a, b) -> a));

        // Reporting persons can belong to any company in the group.
        Map<String, Employee> reportingEmpNoMap = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.getEmpNo() != null && !e.getEmpNo().isBlank())
                .collect(Collectors.toMap(
                        e -> e.getEmpNo().trim().toLowerCase(),
                        e -> e,
                        (a, b) -> a
                ));

        Role employeeRole = roleRepository.findByCode("EMPLOYEE").orElse(null);
        int currentYear = LocalDate.now().getYear();

        EmploymentStatus activeStatus = employmentStatusRepository.findByName("Active").orElse(null);
        EmployeeType permanentType = employeeTypeRepository.findByName("Permanent").orElse(null);

        int success = 0, skipped = 0, failed = 0;
        List<String> errors = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        TransactionTemplate rowTx = new TransactionTemplate(transactionManager);
        rowTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        try (Workbook workbook = new XSSFWorkbook(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            Row headerRow = sheet.getRow(0);
            String fourthHeader = headerRow == null ? null : getCellString(headerRow.getCell(3));
            boolean hasTitleColumn = "Employee Title".equalsIgnoreCase(
                    fourthHeader == null ? "" : fourthHeader.trim());
            int columnOffset = hasTitleColumn ? 1 : 0;
            int rowCount = sheet.getPhysicalNumberOfRows();

            for (int i = 1; i < rowCount; i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;
                final int rowNum = i + 1;

                try {
                    String empNo = getCellString(row.getCell(0));
                    String firstName = getCellString(row.getCell(1));
                    String lastName = getCellString(row.getCell(2));
                    String title = hasTitleColumn ? getCellString(row.getCell(3)) : null;
                    String fullName = getCellString(row.getCell(3 + columnOffset)); // Ã°Å¸â€ â€¢ Full Name
                    String email = getCellString(row.getCell(4 + columnOffset));
                    String mobile = getCellString(row.getCell(5 + columnOffset));
                    String nic = getCellString(row.getCell(6 + columnOffset));
                    String dobStr = getCellString(row.getCell(7 + columnOffset));
                    String dojStr = getCellString(row.getCell(8 + columnOffset));
                    String resignDateStr = getCellString(row.getCell(9 + columnOffset)); // Ã°Å¸â€ â€¢ Resign Date
                    String genderStr = getCellString(row.getCell(10 + columnOffset));
                    String maritalStr = getCellString(row.getCell(11 + columnOffset));
                    String nationality = getCellString(row.getCell(12 + columnOffset));
                    String religion = getCellString(row.getCell(13 + columnOffset));
                    String race = getCellString(row.getCell(14 + columnOffset));
                    String bloodGroup = getCellString(row.getCell(15 + columnOffset));
                    String empType = getCellString(row.getCell(16 + columnOffset));
                    String addr1 = getCellString(row.getCell(17 + columnOffset));
                    String addr2 = getCellString(row.getCell(18 + columnOffset));
                    String city = getCellString(row.getCell(19 + columnOffset));
                    String epfNo = getCellString(row.getCell(20 + columnOffset));
                    String etfNo = getCellString(row.getCell(21 + columnOffset));
                    String branchName = getCellString(row.getCell(22 + columnOffset));
                    String deptName = getCellString(row.getCell(23 + columnOffset));
                    String desigName = getCellString(row.getCell(24 + columnOffset));
                    String gradeName = getCellString(row.getCell(25 + columnOffset));
                    String shiftCode = getCellString(row.getCell(26 + columnOffset));
                    String expYearsStr = getCellString(row.getCell(27 + columnOffset));
                    String eduLevel = getCellString(row.getCell(28 + columnOffset));
                    String passportNo = getCellString(row.getCell(29 + columnOffset));
                    String passExpStr = getCellString(row.getCell(30 + columnOffset));
                    String licNo = getCellString(row.getCell(31 + columnOffset));
                    String licCat = getCellString(row.getCell(32 + columnOffset));
                    String bankName = getCellString(row.getCell(33 + columnOffset));
                    String bankBranch = getCellString(row.getCell(34 + columnOffset));
                    String bankAccNo = getCellString(row.getCell(35 + columnOffset));
                    String bankAccName = getCellString(row.getCell(36 + columnOffset));
                    String ecName = getCellString(row.getCell(37 + columnOffset));
                    String ecRel = getCellString(row.getCell(38 + columnOffset));
                    String ecPhone = getCellString(row.getCell(39 + columnOffset));
                    String ecAddr = getCellString(row.getCell(40 + columnOffset));
                    String district = getCellString(row.getCell(41 + columnOffset));
                    String province = getCellString(row.getCell(42 + columnOffset));
                    String postalCode = getCellString(row.getCell(43 + columnOffset));
                    String countryStr = getCellString(row.getCell(44 + columnOffset));
                    BigDecimal basicSalary = getCellBigDecimal(row.getCell(45 + columnOffset));
                    String reportingEmpNo1 = getCellString(row.getCell(46 + columnOffset));
                    String reportingEmpNo2 = getCellString(row.getCell(47 + columnOffset));
                    String reportingEmpNo3 = getCellString(row.getCell(48 + columnOffset));

                    if (empNo == null || empNo.isBlank() || firstName == null || firstName.isBlank() || lastName == null || lastName.isBlank()) {
                        throw new RuntimeException("Emp No, First Name, and Last Name are required.");
                    }

                    String empNoKey = empNo.trim().toLowerCase();
                    if (empNoMap.containsKey(empNoKey)) {
                        skipped++;
                        continue;
                    }

                    Branch branch = null;
                    if (branchName != null && !branchName.isBlank()) {
                        branch = branchMap.get(branchName.trim().toLowerCase());
                        if (branch == null) throw new RuntimeException("Branch not found in company: '" + branchName + "'");
                    }
                    Shift shift = null;
                    if (shiftCode != null && !shiftCode.isBlank()) {
                        shift = shiftMap.get(shiftCode.trim().toLowerCase());
                        if (shift == null) throw new RuntimeException("Shift not found in company: '" + shiftCode + "'");
                    }
                    Department dept = null;
                    if (deptName != null && !deptName.isBlank()) {
                        dept = deptMap.get(deptName.trim().toLowerCase());
                        if (dept == null) throw new RuntimeException("Department not found in company: '" + deptName + "'");
                    }
                    Designation desig = null;
                    if (desigName != null && !desigName.isBlank()) {
                        desig = desigMap.get(desigName.trim().toLowerCase());
                        if (desig == null) throw new RuntimeException("Designation not found in company: '" + desigName + "'");
                    }
                    Grade grade = null;
                    if (gradeName != null && !gradeName.isBlank()) {
                        grade = gradeMap.get(gradeName.trim().toLowerCase());
                        if (grade == null) throw new RuntimeException("Grade not found in company: '" + gradeName + "'");
                    }
                    if (branch != null && dept != null && dept.getBranch() != null
                            && !dept.getBranch().getId().equals(branch.getId())) {
                        throw new RuntimeException("Department '" + deptName + "' belongs to a different branch than '" + branchName + "'.");
                    }

                    Map<Integer, Employee> resolvedReportingPeople = new LinkedHashMap<>();
                    Map<Integer, String> pendingReportingNumbers = new LinkedHashMap<>();

                    List<String> reportingNumbers = Arrays.asList(
                            reportingEmpNo1, reportingEmpNo2, reportingEmpNo3
                    );

                    Set<String> uniqueReportingNumbers = new HashSet<>();

                    for (int level = 1; level <= 3; level++) {
                        String reportingNumber = reportingNumbers.get(level - 1);

                        if (reportingNumber == null || reportingNumber.isBlank()) {
                            continue;
                        }

                        String reportingKey = reportingNumber.trim().toLowerCase();

                        if (reportingKey.equals(empNo.trim().toLowerCase())) {
                            throw new RuntimeException(
                                    "Employee cannot be their own reporting person (Level " + level + ")."
                            );
                        }

                        if (!uniqueReportingNumbers.add(reportingKey)) {
                            throw new RuntimeException(
                                    "Duplicate Reporting Person Emp No: '" + reportingNumber + "'."
                            );
                        }

                        Employee foundReportingPerson = reportingEmpNoMap.get(reportingKey);

                        if (foundReportingPerson != null) {
                            resolvedReportingPeople.put(level, foundReportingPerson);
                        } else {
                            pendingReportingNumbers.put(level, reportingNumber.trim());
                        }
                    }

                    Employee employee = new Employee();
                    employee.setCompany(company);
                    employee.setEmpNo(empNo.trim());
                    employee.setFirstName(firstName.trim());
                    employee.setLastName(lastName.trim());
                    employee.setTitle(trimOrNull(title));
                    // Ã°Å¸â€ â€¢ Full Name Ã Â¶â€˜Ã Â¶Å¡ Ã Â¶Â±Ã Â·ÂÃ Â¶Â­Ã Â·Å Ã Â¶Â±Ã Â¶Â¸Ã Â·Å  Ã Â·â€žÃ Â¶Â¯Ã Â·ÂÃ Â¶Å“Ã Â¶Â±Ã Â·Å Ã Â¶Â±
                    employee.setFullName(fullName != null && !fullName.isBlank() ? fullName.trim() : (firstName.trim() + " " + lastName.trim()));

                    employee.setEmail(trimOrNull(email));
                    employee.setMobile(trimOrNull(mobile));
                    employee.setNic(trimOrNull(nic));
                    employee.setDateOfBirth(parseDate(dobStr));
                    employee.setDateOfJoining(parseDate(dojStr));
                    employee.setGender(parseEnum(Gender.class, genderStr));
                    employee.setMaritalStatus(parseEnum(MaritalStatus.class, maritalStr));
                    employee.setNationality(nationality != null && !nationality.isBlank() ? nationality.trim() : "Sri Lankan");
                    employee.setReligion(trimOrNull(religion));
                    employee.setRace(trimOrNull(race));
                    employee.setBloodGroup(trimOrNull(bloodGroup));
                    employee.setEmploymentType(empType != null && !empType.isBlank() ? empType.trim().toUpperCase() : "FULL_TIME");
                    employee.setAddressLine1(trimOrNull(addr1));
                    employee.setAddressLine2(trimOrNull(addr2));
                    employee.setCity(trimOrNull(city));
                    employee.setDistrict(trimOrNull(district));
                    employee.setProvince(trimOrNull(province));
                    employee.setPostalCode(trimOrNull(postalCode));
                    employee.setCountry(countryStr != null && !countryStr.isBlank() ? countryStr.trim() : "Sri Lanka");
                    employee.setEpfNo(trimOrNull(epfNo));
                    employee.setEtfNo(trimOrNull(etfNo));
                    employee.setBranch(branch);
                    employee.setShift(shift);
                    employee.setDepartment(dept);
                    employee.setDesignation(desig);
                    employee.setGrade(grade);
                    employee.setTotalExperienceYears(parseInteger(expYearsStr));
                    employee.setHighestEducationLevel(trimOrNull(eduLevel));
                    employee.setPassportNo(trimOrNull(passportNo));
                    employee.setPassportExpiry(parseDate(passExpStr));
                    employee.setDrivingLicenseNo(trimOrNull(licNo));
                    employee.setDrivingLicenseCategory(trimOrNull(licCat));

                    // Ã°Å¸â€ â€¢ Resign Date Ã Â¶â€˜Ã Â¶Å¡ Ã Â¶Â­Ã Â·â€™Ã Â¶ÂºÃ Â·â„¢Ã Â¶Â±Ã Â·â‚¬Ã Â·Â Ã Â¶Â±Ã Â¶Â¸Ã Â·Å  Resigned Ã Â¶Å¡Ã Â¶Â»Ã Â¶Â±Ã Â·Å Ã Â¶Â±
                    LocalDate resignDate = parseDate(resignDateStr);
                    if (resignDate != null) {
                        EmploymentStatus resignedStatus = employmentStatusRepository.findByName("Resigned").orElse(null);
                        if (resignedStatus != null) {
                            employee.setEmploymentStatus(resignedStatus);
                            employee.setActive(false);
                        } else {
                            employee.setEmploymentStatus(activeStatus);
                            employee.setActive(true);
                        }
                    } else {
                        employee.setEmploymentStatus(activeStatus);
                        employee.setActive(true);
                    }

                    employee.setEmployeeType(permanentType);
                    employee.setSalaryType(SalaryType.MONTHLY);

                    for (Map.Entry<Integer, Employee> entry : resolvedReportingPeople.entrySet()) {
                        employee.getReportingPersons().add(EmployeeReportingPerson.builder()
                                .employee(employee)
                                .reportingPerson(entry.getValue())
                                .approvalLevel(entry.getKey())
                                .build());
                    }

                    final Map<Integer, String> finalPendingReportingNumbers =
                            new LinkedHashMap<>(pendingReportingNumbers);

                    if (anyNotBlank(bankName, bankBranch, bankAccNo, bankAccName)) {
                        employee.getBankDetails().add(EmployeeBankDetail.builder()
                                .employee(employee).bankName(trimOrNull(bankName)).branchName(trimOrNull(bankBranch))
                                .accountNumber(trimOrNull(bankAccNo)).accountHolderName(trimOrNull(bankAccName)).build());
                    }

                    if (anyNotBlank(ecName, ecRel, ecPhone, ecAddr)) {
                        employee.getEmergencyContacts().add(EmployeeEmergencyContact.builder()
                                .employee(employee).contactName(trimOrNull(ecName)).relationship(trimOrNull(ecRel))
                                .phoneNumber(trimOrNull(ecPhone)).address(trimOrNull(ecAddr)).build());
                    }

                    final String[] userWarning = new String[1];
                    final Employee[] savedHolder = new Employee[1];
                    final String finalEmail = trimOrNull(email);
                    final String finalFirstName = firstName.trim();
                    final String finalLastName = lastName.trim();
                    final String finalEmpNo = empNo.trim();
                    final String tempPassword = "Welcome@123";

                    rowTx.executeWithoutResult(status -> {
                        Employee saved = employeeRepository.save(employee);

                        if (finalEmail != null && !finalEmail.isBlank() && employeeRole != null) {
                            if (!userRepository.existsByUsername(finalEmpNo)) {
                                if (userRepository.existsByEmail(finalEmail)) {
            userWarning[0] = "Email " + finalEmail + " already exists - user account not created for " + finalEmpNo;
                                } else {
                                    User user = User.builder()
                                            .company(company).employeeId(saved.getId()).username(finalEmpNo)
                                            .email(finalEmail).firstName(finalFirstName).lastName(finalLastName)
                                            .passwordHash(passwordEncoder.encode(tempPassword))
                                            .status(UserStatus.ACTIVE).mustChangePassword(true).build();
                                    user.getRoles().add(employeeRole);
                                    User savedUser = userRepository.save(user);

                                    sendWelcomeEmailWithResetLink(savedUser, tempPassword);
                                }
                            }
                        }

                        leaveBalanceService.ensureBalancesGenerated(saved, currentYear);

                        // Store reporting persons that have not been uploaded yet.
                        for (Map.Entry<Integer, String> entry : finalPendingReportingNumbers.entrySet()) {
                            pendingReportingRepository.save(PendingEmployeeReportingPerson.builder()
                                    .employee(saved)
                                    .reportingEmpNo(entry.getValue())
                                    .approvalLevel(entry.getKey())
                                    .build());
                        }

                        // Resolve pending references when this employee is uploaded.
                        List<PendingEmployeeReportingPerson> waitingEmployees =
                                pendingReportingRepository.findByReportingEmpNoIgnoreCase(saved.getEmpNo());

                        List<PendingEmployeeReportingPerson> resolvedPending = new ArrayList<>();

                        for (PendingEmployeeReportingPerson pending : waitingEmployees) {
                            Employee subject = pending.getEmployee();

                            if (subject == null || Objects.equals(subject.getId(), saved.getId())) {
                                resolvedPending.add(pending);
                                continue;
                            }

                            boolean alreadyLinked = subject.getReportingPersons().stream()
                                    .anyMatch(link -> link.getReportingPerson() != null
                                            && Objects.equals(
                                                    link.getReportingPerson().getId(),
                                                    saved.getId()
                                            ));

                            boolean levelOccupied = subject.getReportingPersons().stream()
                                    .anyMatch(link -> link.getApprovalLevel() == pending.getApprovalLevel());

                            if (alreadyLinked) {
                                resolvedPending.add(pending);
                            } else if (!levelOccupied) {
                                subject.getReportingPersons().add(EmployeeReportingPerson.builder()
                                        .employee(subject)
                                        .reportingPerson(saved)
                                        .approvalLevel(pending.getApprovalLevel())
                                        .build());

                                employeeRepository.save(subject);
                                resolvedPending.add(pending);
                            }
                        }

                        if (!resolvedPending.isEmpty()) {
                            pendingReportingRepository.deleteAll(resolvedPending);
                        }

                        savedHolder[0] = saved;
                    });

                    if (savedHolder[0] != null) {
                        empNoMap.put(savedHolder[0].getEmpNo().toLowerCase().trim(), savedHolder[0]);
                        reportingEmpNoMap.put(
                                savedHolder[0].getEmpNo().toLowerCase().trim(),
                                savedHolder[0]
                        );
                    }

                    success++;
                    if (userWarning[0] != null) {
                        warnings.add("Row " + rowNum + ": " + userWarning[0]);
                    }

                    if (savedHolder[0] != null && basicSalary != null && basicSalary.compareTo(BigDecimal.ZERO) > 0) {
                        try {
                            LocalDate effectiveFrom = savedHolder[0].getDateOfJoining() != null
                                    ? savedHolder[0].getDateOfJoining()
                                    : LocalDate.now();

                            salaryStructureService.save(savedHolder[0].getId(), new SalaryStructureRequest(
                                    basicSalary,
                                    BigDecimal.ZERO,
                                    BigDecimal.ZERO,
                                    BigDecimal.ZERO,
                                    false,
                                    false,
                                    true,
                                    null,
                                    effectiveFrom,
                                    "Auto-created via bulk upload"
                            ));
                        } catch (Exception e) {
                            warnings.add("Row " + rowNum + ": Employee saved but salary structure failed: " + e.getMessage());
                        }
                    }

                } catch (Exception e) {
                    String msg = e.getMessage();
                    if (msg == null || msg.isBlank()) msg = e.getClass().getSimpleName();
                    errors.add("Row " + rowNum + ": " + msg);
                    failed++;
                }
            }
        }

        return new BulkUploadResponse(success, skipped, failed, errors, warnings);
    }

    public byte[] generateBulkUploadTemplate() throws IOException {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Employee Template");
            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);
            CellStyle requiredStyle = workbook.createCellStyle();
            requiredStyle.cloneStyleFrom(headerStyle);
            requiredStyle.setFillForegroundColor(IndexedColors.LIGHT_YELLOW.getIndex());
            requiredStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < TEMPLATE_HEADERS.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(TEMPLATE_HEADERS[i]);
                cell.setCellStyle(i < 3 ? requiredStyle : headerStyle);
            }

            Row sample = sheet.createRow(1);
            sample.createCell(0).setCellValue("EMP-100");
            sample.createCell(1).setCellValue("John");
            sample.createCell(2).setCellValue("Doe");
            sample.createCell(3).setCellValue("Mr");
            sample.createCell(4).setCellValue("John Doe"); // Ã°Å¸â€ â€¢ Full Name
            sample.createCell(5).setCellValue("john.doe@example.com");
            sample.createCell(6).setCellValue("0771234567");
            sample.createCell(7).setCellValue("199012345678");
            sample.createCell(8).setCellValue("1990-01-01");
            sample.createCell(9).setCellValue("2023-01-15");
            sample.createCell(10).setCellValue(""); // Ã°Å¸â€ â€¢ Resign Date (optional)
            sample.createCell(11).setCellValue("MALE");
            sample.createCell(12).setCellValue("MARRIED");
            sample.createCell(13).setCellValue("Sri Lankan");
            sample.createCell(14).setCellValue("Buddhist");
            sample.createCell(15).setCellValue("Sinhalese");
            sample.createCell(16).setCellValue("O+");
            sample.createCell(17).setCellValue("FULL_TIME");
            sample.createCell(18).setCellValue("No. 12, Galle Road");
            sample.createCell(19).setCellValue("Apt 4B");
            sample.createCell(20).setCellValue("Colombo");
            sample.createCell(21).setCellValue("EPF-12345");
            sample.createCell(22).setCellValue("ETF-67890");
            sample.createCell(23).setCellValue("Colombo Branch");
            sample.createCell(24).setCellValue("IT");
            sample.createCell(25).setCellValue("Software Engineer");
            sample.createCell(26).setCellValue("Grade 2");
            sample.createCell(27).setCellValue("SFT_DEFAULT");
            sample.createCell(28).setCellValue(3);
            sample.createCell(29).setCellValue("B.Sc. Computer Science");
            sample.createCell(30).setCellValue("N1234567");
            sample.createCell(31).setCellValue("2030-12-31");
            sample.createCell(32).setCellValue("B1234567");
            sample.createCell(33).setCellValue("B");
            sample.createCell(34).setCellValue("Commercial Bank");
            sample.createCell(35).setCellValue("Colombo Main");
            sample.createCell(36).setCellValue("001234567890");
            sample.createCell(37).setCellValue("John Doe");
            sample.createCell(38).setCellValue("Jane Doe");
            sample.createCell(39).setCellValue("Spouse");
            sample.createCell(40).setCellValue("0779876543");
            sample.createCell(41).setCellValue("No. 5, Kandy Road, Colombo");
            sample.createCell(42).setCellValue("Colombo");
            sample.createCell(43).setCellValue("Western");
            sample.createCell(44).setCellValue("00100");
            sample.createCell(45).setCellValue("Sri Lanka");
            sample.createCell(46).setCellValue(50000);
            sample.createCell(47).setCellValue("");
            sample.createCell(48).setCellValue("");
            sample.createCell(49).setCellValue("");

            for (int i = 0; i < TEMPLATE_HEADERS.length; i++) sheet.autoSizeColumn(i);
            sheet.createFreezePane(0, 1);

            workbook.write(out);
            return out.toByteArray();
        }
    }

    private <E extends Enum<E>> E parseEnum(Class<E> type, String value) {
        if (value == null || value.isBlank()) return null;
        String normalized = value.trim().toUpperCase().replace(' ', '_');
        try { return Enum.valueOf(type, normalized); }
        catch (IllegalArgumentException ex) {
            throw new RuntimeException("Invalid " + type.getSimpleName() + " value: '" + value + "'. Expected one of: " + Arrays.toString(type.getEnumConstants()));
        }
    }

    private Integer parseInteger(String value) {
        if (value == null || value.isBlank()) return null;
        try { return Integer.parseInt(value.trim()); }
        catch (NumberFormatException ex) { throw new RuntimeException("Invalid number: '" + value + "'"); }
    }

    private LocalDate parseDate(String value) {
        if (value == null || value.isBlank()) return null;
        try { return LocalDate.parse(value.trim()); }
        catch (Exception ex) { throw new RuntimeException("Invalid date (expected YYYY-MM-DD): '" + value + "'"); }
    }

    private static String trimOrNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static boolean anyNotBlank(String... values) {
        for (String v : values) { if (v != null && !v.isBlank()) return true; }
        return false;
    }

    private String getCellString(Cell cell) {
        if (cell == null) return null;
        switch (cell.getCellType()) {
            case STRING: return cell.getStringCellValue().trim();
            case NUMERIC:
                if (DateUtil.isCellDateFormatted(cell)) return cell.getLocalDateTimeCellValue().toLocalDate().toString();
                return String.valueOf((long) cell.getNumericCellValue());
            default: return null;
        }
    }

    private BigDecimal getCellBigDecimal(Cell cell) {
        if (cell == null) return null;
        if (cell.getCellType() == CellType.NUMERIC && !DateUtil.isCellDateFormatted(cell)) {
            return BigDecimal.valueOf(cell.getNumericCellValue());
        }
        if (cell.getCellType() == CellType.STRING) {
            String s = cell.getStringCellValue().trim();
            if (s.isEmpty()) return null;
            try { return new BigDecimal(s); }
            catch (NumberFormatException ex) { throw new RuntimeException("Invalid salary amount: '" + s + "'"); }
        }
        return null;
    }

    public List<EmployeeBasicDto> getBasicEmployeeList() {
        return employeeRepository.findAll().stream()
                .map(e -> new EmployeeBasicDto(
                        e.getId(),
                        e.getFirstName(),
                        e.getLastName(),
                        e.getEmpNo()
                ))
                .toList();
    }
}
