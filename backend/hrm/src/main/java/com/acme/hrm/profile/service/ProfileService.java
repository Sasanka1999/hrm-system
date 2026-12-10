package com.acme.hrm.profile.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeBankDetail;
import com.acme.hrm.employee.domain.EmployeeEmergencyContact;
import com.acme.hrm.employee.domain.EmployeeReportingPerson;
import com.acme.hrm.employee.dto.*;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.profile.domain.ProfileChangeRequest;
import com.acme.hrm.profile.domain.ProfileChangeType;
import com.acme.hrm.profile.dto.ChangeRequestDto;
import com.acme.hrm.profile.dto.ChangeRequestResponse;
import com.acme.hrm.profile.dto.ProfileApproveRejectDto;
import com.acme.hrm.profile.dto.ProfileSelfUpdateDto;
import com.acme.hrm.profile.repository.ProfileChangeRequestRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Jackson 3
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.Period;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final EmployeeRepository employeeRepository;
    private final ProfileChangeRequestRepository changeRequestRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public EmployeeResponse getMyProfile() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) throw new RuntimeException("User is not linked to an employee.");
        Employee e = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));
        return mapToResponse(e);
    }

    @Transactional
    public EmployeeResponse updateMyProfile(ProfileSelfUpdateDto dto) {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) throw new RuntimeException("User is not linked to an employee.");
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        if (dto.mobile() != null) employee.setMobile(dto.mobile());
        if (dto.email() != null) employee.setEmail(dto.email());
        if (dto.photoUrl() != null) employee.setPhotoUrl(dto.photoUrl());

        if (dto.emergencyContacts() != null) {
            employee.getEmergencyContacts().clear();
            for (EmergencyContactDto c : dto.emergencyContacts()) {
                employee.getEmergencyContacts().add(EmployeeEmergencyContact.builder()
                        .employee(employee)
                        .contactName(c.contactName())
                        .relationship(c.relationship())
                        .phoneNumber(c.phoneNumber())
                        .address(c.address())
                        .build());
            }
        }

        Employee saved = employeeRepository.save(employee);
        return mapToResponse(saved);
    }

    @Transactional
    public ChangeRequestResponse submitChangeRequest(ChangeRequestDto dto) throws Exception {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) throw new RuntimeException("User is not linked to an employee.");
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        ProfileChangeType type = ProfileChangeType.valueOf(dto.changeType());

        Employee currentApprover = employee.getReportingPersons().stream()
                .filter(erp -> erp.getApprovalLevel() == 1)
                .map(EmployeeReportingPerson::getReportingPerson)
                .findFirst().orElse(null);

        String jsonData = objectMapper.writeValueAsString(dto.data());

        ProfileChangeRequest req = ProfileChangeRequest.builder()
                .employee(employee)
                .changeType(type)
                .requestData(jsonData)
                .status(currentApprover == null ? "APPROVED" : "PENDING")
                .currentApprover(currentApprover)
                .build();

        ProfileChangeRequest saved = changeRequestRepository.save(req);

        if (currentApprover == null) {
            applyChangeRequest(saved);
        }

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ChangeRequestResponse> getMyChangeRequests() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) return List.of();
        return changeRequestRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId)
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ChangeRequestResponse> getPendingApprovals() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) return List.of();
        return changeRequestRepository.findAll().stream()
                .filter(r -> r.getCurrentApprover() != null
                        && r.getCurrentApprover().getId().equals(employeeId)
                        && "PENDING".equals(r.getStatus()))
                .map(this::mapToResponse).toList();
    }

    @Transactional
    public ChangeRequestResponse approveOrReject(Long id, ProfileApproveRejectDto dto) {
        ProfileChangeRequest req = changeRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        if ("REJECTED".equalsIgnoreCase(dto.status())) {
            req.setStatus("REJECTED");
            req.setAdminComment(dto.adminComment());
        } else if ("APPROVED".equalsIgnoreCase(dto.status())) {
            Employee currentApprover = req.getCurrentApprover();
            if (currentApprover == null) {
                throw new RuntimeException("No current approver set.");
            }

            int currentLevel = req.getEmployee().getReportingPersons().stream()
                    .filter(erp -> erp.getReportingPerson().getId().equals(currentApprover.getId()))
                    .map(EmployeeReportingPerson::getApprovalLevel)
                    .findFirst().orElse(0);

            Employee nextApprover = req.getEmployee().getReportingPersons().stream()
                    .filter(erp -> erp.getApprovalLevel() == currentLevel + 1)
                    .map(EmployeeReportingPerson::getReportingPerson)
                    .findFirst().orElse(null);

            if (nextApprover != null) {
                req.setCurrentApprover(nextApprover);
                req.setStatus("PENDING");
            } else {
                req.setStatus("APPROVED");
                req.setCurrentApprover(null);
                req.setAdminComment(dto.adminComment());
                try { applyChangeRequest(req); } catch (Exception e) {
                    throw new RuntimeException("Failed to apply approved changes: " + e.getMessage());
                }
            }
        }
        return mapToResponse(changeRequestRepository.save(req));
    }

    private void applyChangeRequest(ProfileChangeRequest req) throws Exception {
        Employee employee = req.getEmployee();

        if (req.getChangeType() == ProfileChangeType.BANK_DETAIL) {
            BankDetailDto bank = objectMapper.readValue(req.getRequestData(), BankDetailDto.class);
            employee.getBankDetails().clear();
            employee.getBankDetails().add(EmployeeBankDetail.builder()
                    .employee(employee)
                    .bankName(bank.bankName())
                    .branchName(bank.branchName())
                    .accountNumber(bank.accountNumber())
                    .accountHolderName(bank.accountHolderName())
                    .build());
            employeeRepository.save(employee);

        } else if (req.getChangeType() == ProfileChangeType.EMERGENCY_CONTACT) {
            EmergencyContactDto[] contacts = objectMapper.readValue(
                    req.getRequestData(), EmergencyContactDto[].class);
            employee.getEmergencyContacts().clear();
            for (EmergencyContactDto c : contacts) {
                employee.getEmergencyContacts().add(EmployeeEmergencyContact.builder()
                        .employee(employee)
                        .contactName(c.contactName())
                        .relationship(c.relationship())
                        .phoneNumber(c.phoneNumber())
                        .address(c.address())
                        .build());
            }
            employeeRepository.save(employee);
        }
    }

    private ChangeRequestResponse mapToResponse(ProfileChangeRequest r) {
        return new ChangeRequestResponse(
                r.getId(),
                r.getEmployee().getFirstName() + " " + r.getEmployee().getLastName(),
                r.getEmployee().getEmpNo(),
                r.getChangeType().name(),
                r.getRequestData(),
                r.getStatus(),
                r.getCurrentApprover() != null
                        ? r.getCurrentApprover().getFirstName() + " " + r.getCurrentApprover().getLastName()
                        : null,
                r.getAdminComment(),
                r.getCreatedAt()
        );
    }

    // ============================================================
    // ENTITY → DTO — order MUST match EmployeeResponse record EXACTLY (59 Arguments)
    // ============================================================
    private EmployeeResponse mapToResponse(Employee e) {
        // --- Calculate Age / Retirement ---
        Integer age = null;
        Integer yearsToRetirement = null;
        if (e.getDateOfBirth() != null) {
            age = Period.between(e.getDateOfBirth(), LocalDate.now()).getYears();
            yearsToRetirement = Math.max(0, 60 - age);
        }

        // --- Calculate Experience at Company ---
        String experienceAtCompany = "-";
        if (e.getDateOfJoining() != null) {
            Period p = Period.between(e.getDateOfJoining(), LocalDate.now());
            experienceAtCompany = p.getYears() + " years " + p.getMonths() + " months";
        }

        // --- Lists ---
        List<ReportingPersonDto> rpDtos = e.getReportingPersons().stream()
                .sorted(Comparator.comparing(EmployeeReportingPerson::getApprovalLevel))
                .map(erp -> new ReportingPersonDto(
                        erp.getReportingPerson().getId(),
                        erp.getReportingPerson().getFirstName() + " " + erp.getReportingPerson().getLastName(),
                        erp.getApprovalLevel()
                )).toList();

        List<BankDetailDto> bankDtos = e.getBankDetails().stream()
                .map(b -> new BankDetailDto(
                        b.getBankName(), b.getBranchName(), b.getAccountNumber(), b.getAccountHolderName()
                )).toList();

        List<EmergencyContactDto> emergDtos = e.getEmergencyContacts().stream()
                .map(ec -> new EmergencyContactDto(
                        ec.getContactName(), ec.getRelationship(), ec.getPhoneNumber(), ec.getAddress()
                )).toList();

        List<PreviousEmploymentDto> prevDtos = e.getPreviousEmployments().stream()
                .map(p -> new PreviousEmploymentDto(
                        p.getJobTitle(), p.getCompanyName(), p.getStartDate(), p.getEndDate(), p.getReasonForLeaving()
                )).toList();

        List<SkillDto> skillDtos = e.getSkills().stream()
                .map(s -> new SkillDto(s.getSkillName(), s.getProficiency(), s.getYearsOfExperience()))
                .toList();

        List<LanguageDto> langDtos = e.getLanguages().stream()
                .map(l -> new LanguageDto(l.getLanguage(), l.getProficiency()))
                .toList();

        // ⚠️ 59 ARGS ORDER MUST MATCH EXACTLY
        return new EmployeeResponse(
                e.getId(), // 1
                e.getCompany() != null ? e.getCompany().getId() : null, // 2 🆕 Null Check
                e.getCompany() != null ? e.getCompany().getName() : "No Company", // 3 🆕 Null Check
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
                emergDtos, // 14
                prevDtos, // 15
                skillDtos, // 16
                langDtos, // 17
                e.getEmpNo(), // 18
                e.getFirstName(), // 19
                e.getLastName(), // 20
                e.getTitle(), // 21
                e.getFullName(), // 21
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
                e.getDailyRate(), // 61
                e.getDailyTransportAllowance() // 62
        );
    }
}