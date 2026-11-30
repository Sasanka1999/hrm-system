package com.acme.hrm.employee.service;

import com.acme.hrm.common.service.AuditLogService;
import com.acme.hrm.employee.domain.*;
import com.acme.hrm.employee.dto.EmployeeMovementRequest;
import com.acme.hrm.employee.dto.EmployeeMovementResponse;
import com.acme.hrm.employee.repository.EmployeeMovementRepository;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.domain.*;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.*;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.payroll.domain.EmployeeSalaryStructure;
import com.acme.hrm.payroll.repository.EmployeeSalaryStructureRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EmployeeMovementService {

    private final EmployeeMovementRepository movementRepository;
    private final EmployeeRepository employeeRepository;
    private final BranchRepository branchRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final GradeRepository gradeRepository;
    private final EmployeeSalaryStructureRepository salaryRepository;
    private final CompanyService companyService;
    private final AuditLogService auditLogService;

    // ==================== CREATE ====================
    @Transactional
    public EmployeeMovementResponse create(Long employeeId, EmployeeMovementRequest req) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        if (employee.isDeleted()) {
            throw new RuntimeException("Cannot create movement for a deleted employee.");
        }

        // ✅ FIXED: Enum වෙනුවට Entity එකේ getName() පාවිච්චි කිරීම
        if (employee.getEmploymentStatus() != null && "Resigned".equalsIgnoreCase(employee.getEmploymentStatus().getName())) {
            throw new RuntimeException("Cannot create movement for a resigned employee.");
        }

        if (req.effectiveDate().isBefore(LocalDate.now().minusDays(1))) {
            throw new RuntimeException("Effective date cannot be in the past.");
        }

        EmployeeMovement m = new EmployeeMovement();
        m.setEmployee(employee);
        m.setCompany(employee.getCompany());
        m.setMovementType(req.movementType());
        m.setStatus(MovementStatus.PENDING);

        // Snapshot current values
        m.setOldBranch(employee.getBranch());
        m.setOldDepartment(employee.getDepartment());
        m.setOldDesignation(employee.getDesignation());
        m.setOldGrade(employee.getGrade());
        m.setOldBasicSalary(currentBasicSalary(employee.getId()));

        // Set new targets
        m.setNewBranch(req.newBranchId() != null ? branchRepository.findById(req.newBranchId()).orElse(null) : null);
        m.setNewDepartment(req.newDepartmentId() != null ? departmentRepository.findById(req.newDepartmentId()).orElse(null) : null);
        m.setNewDesignation(req.newDesignationId() != null ? designationRepository.findById(req.newDesignationId()).orElse(null) : null);
        m.setNewGrade(req.newGradeId() != null ? gradeRepository.findById(req.newGradeId()).orElse(null) : null);
        m.setNewBasicSalary(req.newBasicSalary());

        validateMovementTypePayload(m);

        m.setEffectiveDate(req.effectiveDate());
        m.setReason(req.reason());
        m.setNotes(req.notes());

        var current = SecurityUtils.getCurrentUser();
        m.setRequestedByUserId(current != null ? current.getId() : null);
        m.setRequestedAt(LocalDateTime.now());

        EmployeeMovement saved = movementRepository.save(m);

        auditLogService.log("CREATE", "EmployeeMovement", saved.getId(), null,
                "Requested " + req.movementType() + " for " + employee.getEmpNo()
                        + " - " + employee.getFirstName() + " " + employee.getLastName()
                        + " (effective " + req.effectiveDate() + ")");

        return mapToResponse(saved);
    }

    // ==================== APPROVE ====================
    @Transactional
    public EmployeeMovementResponse approve(Long id) {
        EmployeeMovement m = loadPending(id);
        var current = SecurityUtils.getCurrentUser();
        if (current != null && !current.hasRole("SUPER_ADMIN") && !current.hasRole("ADMIN") && !current.hasRole("HR_EXECUTIVE")) {
            throw new RuntimeException("You do not have permission to approve movements.");
        }

        m.setStatus(MovementStatus.APPROVED);
        m.setApprovedByUserId(current != null ? current.getId() : null);
        m.setApprovedAt(LocalDateTime.now());

        // Auto-apply if effective date is today or in the past
        if (!m.getEffectiveDate().isAfter(LocalDate.now())) {
            applyMovement(m);
        }

        EmployeeMovement saved = movementRepository.save(m);

        auditLogService.log("APPROVE", "EmployeeMovement", saved.getId(),
                "Status: PENDING",
                "Status: " + saved.getStatus() + " - " + saved.getMovementType()
                        + " for " + saved.getEmployee().getEmpNo());

        return mapToResponse(saved);
    }

    // ==================== REJECT ====================
    @Transactional
    public EmployeeMovementResponse reject(Long id, String rejectionReason) {
        EmployeeMovement m = loadPending(id);
        var current = SecurityUtils.getCurrentUser();
        if (current != null && !current.hasRole("SUPER_ADMIN") && !current.hasRole("ADMIN") && !current.hasRole("HR_EXECUTIVE")) {
            throw new RuntimeException("You do not have permission to reject movements.");
        }
        if (rejectionReason == null || rejectionReason.isBlank()) {
            throw new RuntimeException("Rejection reason is required.");
        }

        m.setStatus(MovementStatus.REJECTED);
        m.setRejectedByUserId(current != null ? current.getId() : null);
        m.setRejectedAt(LocalDateTime.now());
        m.setRejectionReason(rejectionReason);

        EmployeeMovement saved = movementRepository.save(m);

        auditLogService.log("REJECT", "EmployeeMovement", saved.getId(),
                "Status: PENDING",
                "Status: REJECTED - Reason: " + rejectionReason);

        return mapToResponse(saved);
    }

    // ==================== MANUAL APPLY ====================
    @Transactional
    public EmployeeMovementResponse apply(Long id) {
        EmployeeMovement m = movementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Movement not found"));

        if (m.getStatus() != MovementStatus.APPROVED) {
            throw new RuntimeException("Only APPROVED movements can be applied. Current status: " + m.getStatus());
        }

        applyMovement(m);
        EmployeeMovement saved = movementRepository.save(m);

        auditLogService.log("APPLY", "EmployeeMovement", saved.getId(),
                "Status: APPROVED",
                "Status: APPLIED - " + saved.getMovementType()
                        + " for " + saved.getEmployee().getEmpNo()
                        + " (effective " + saved.getEffectiveDate() + ")");

        return mapToResponse(saved);
    }

    // ==================== CANCEL ====================
    @Transactional
    public void cancel(Long id) {
        EmployeeMovement m = movementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Movement not found"));

        if (m.getStatus() != MovementStatus.PENDING) {
            throw new RuntimeException("Only PENDING movements can be cancelled.");
        }

        m.setStatus(MovementStatus.CANCELLED);
        movementRepository.save(m);

        auditLogService.log("CANCEL", "EmployeeMovement", m.getId(),
                "Status: PENDING",
                "Status: CANCELLED");
    }

    // ==================== AUTO-APPLY SCHEDULED ====================
    @Scheduled(cron = "0 0 2 * * *") // 2 AM daily
    @Transactional
    public void autoApplyDueMovements() {
        LocalDate today = LocalDate.now();
        List<EmployeeMovement> due = movementRepository
                .findByStatusAndEffectiveDateLessThanEqualAndDeletedFalse(MovementStatus.APPROVED, today);

        for (EmployeeMovement m : due) {
            try {
                applyMovement(m);
                movementRepository.save(m);
                auditLogService.log("AUTO_APPLY", "EmployeeMovement", m.getId(),
                        "Status: APPROVED",
                        "Status: APPLIED (auto-scheduled)");
            } catch (Exception ex) {
                System.err.println("Auto-apply failed for movement " + m.getId() + ": " + ex.getMessage());
            }
        }
    }

    // ==================== READS ====================
    @Transactional(readOnly = true)
    public List<EmployeeMovementResponse> getByEmployee(Long employeeId) {
        return movementRepository
                .findByEmployeeIdAndDeletedFalseOrderByEffectiveDateDesc(employeeId)
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<EmployeeMovementResponse> getMyMovements() {
        var current = SecurityUtils.getCurrentUser();
        if (current == null || current.getEmployeeId() == null) {
            throw new RuntimeException("User is not linked to an employee.");
        }
        return getByEmployee(current.getEmployeeId());
    }

    @Transactional(readOnly = true)
    public List<EmployeeMovementResponse> getPendingForApproval() {
        Set<Long> allowedCompanyIds = allowedCompanyIdsOrNull();
        return movementRepository.findByStatusAndDeletedFalse(MovementStatus.PENDING).stream()
                .filter(m -> allowedCompanyIds == null
                        || (m.getCompany() != null && allowedCompanyIds.contains(m.getCompany().getId())))
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<EmployeeMovementResponse> getAllMovements() {
        Set<Long> allowedCompanyIds = allowedCompanyIdsOrNull();
        return movementRepository.findAll().stream()
                .filter(m -> !m.isDeleted())
                .filter(m -> allowedCompanyIds == null
                        || (m.getCompany() != null && allowedCompanyIds.contains(m.getCompany().getId())))
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(this::mapToResponse).toList();
    }

    // ==================== HELPERS ====================
    private EmployeeMovement loadPending(Long id) {
        EmployeeMovement m = movementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Movement not found"));
        if (m.getStatus() != MovementStatus.PENDING) {
            throw new RuntimeException("Only PENDING movements can be processed. Current status: " + m.getStatus());
        }
        return m;
    }

    private void validateMovementTypePayload(EmployeeMovement m) {
        switch (m.getMovementType()) {
            case PROMOTION, DEMOTION -> {
                if (m.getNewDesignation() == null && m.getNewGrade() == null && m.getNewBasicSalary() == null) {
                    throw new RuntimeException("Promotion/Demotion must specify at least one of: designation, grade, or basic salary.");
                }
            }
            case TRANSFER -> {
                if (m.getNewBranch() == null && m.getNewDepartment() == null) {
                    throw new RuntimeException("Transfer must specify at least one of: branch or department.");
                }
            }
            case SALARY_REVISION -> {
                if (m.getNewBasicSalary() == null || m.getNewBasicSalary().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new RuntimeException("Salary revision requires a valid new basic salary.");
                }
            }
        }
    }

    private void applyMovement(EmployeeMovement m) {
        Employee e = m.getEmployee();

        switch (m.getMovementType()) {
            case TRANSFER -> {
                if (m.getNewBranch() != null) e.setBranch(m.getNewBranch());
                if (m.getNewDepartment() != null) e.setDepartment(m.getNewDepartment());
            }
            case PROMOTION, DEMOTION -> {
                if (m.getNewDesignation() != null) e.setDesignation(m.getNewDesignation());
                if (m.getNewGrade() != null) e.setGrade(m.getNewGrade());
            }
            case SALARY_REVISION -> { /* handled below */ }
        }

        // Salary update (applies to PROMOTION, DEMOTION, SALARY_REVISION)
        if (m.getNewBasicSalary() != null && m.getNewBasicSalary().compareTo(BigDecimal.ZERO) > 0) {
            EmployeeSalaryStructure structure = salaryRepository.findByEmployeeId(e.getId())
                    .orElseGet(() -> {
                        EmployeeSalaryStructure ns = new EmployeeSalaryStructure();
                        ns.setEmployee(e);
                        ns.setEffectiveFrom(m.getEffectiveDate());
                        return ns;
                    });
            structure.setBasicSalary(m.getNewBasicSalary());
            if (structure.getEffectiveFrom() == null) {
                structure.setEffectiveFrom(m.getEffectiveDate());
            }
            salaryRepository.save(structure);
        }

        employeeRepository.save(e);

        m.setStatus(MovementStatus.APPLIED);
        m.setAppliedAt(LocalDateTime.now());
    }

    private BigDecimal currentBasicSalary(Long employeeId) {
        return salaryRepository.findByEmployeeId(employeeId)
                .map(EmployeeSalaryStructure::getBasicSalary)
                .orElse(null);
    }

    private Set<Long> allowedCompanyIdsOrNull() {
        if (SecurityUtils.isSuperAdmin()) return null;
        List<CompanyResponse> allowed = companyService.getAllCompanies();
        return allowed.stream().map(CompanyResponse::id).collect(Collectors.toSet());
    }

    private EmployeeMovementResponse mapToResponse(EmployeeMovement m) {
        Employee e = m.getEmployee();
        return new EmployeeMovementResponse(
                m.getId(),
                e.getId(),
                e.getFirstName() + " " + e.getLastName(),
                e.getEmpNo(),
                m.getCompany() != null ? m.getCompany().getId() : null,
                m.getMovementType().name(),
                m.getStatus().name(),

                m.getOldBranch() != null ? m.getOldBranch().getId() : null,
                m.getOldBranch() != null ? m.getOldBranch().getName() : null,
                m.getOldDepartment() != null ? m.getOldDepartment().getId() : null,
                m.getOldDepartment() != null ? m.getOldDepartment().getName() : null,
                m.getOldDesignation() != null ? m.getOldDesignation().getId() : null,
                m.getOldDesignation() != null ? m.getOldDesignation().getName() : null,
                m.getOldGrade() != null ? m.getOldGrade().getId() : null,
                m.getOldGrade() != null ? m.getOldGrade().getName() : null,
                m.getOldBasicSalary(),

                m.getNewBranch() != null ? m.getNewBranch().getId() : null,
                m.getNewBranch() != null ? m.getNewBranch().getName() : null,
                m.getNewDepartment() != null ? m.getNewDepartment().getId() : null,
                m.getNewDepartment() != null ? m.getNewDepartment().getName() : null,
                m.getNewDesignation() != null ? m.getNewDesignation().getId() : null,
                m.getNewDesignation() != null ? m.getNewDesignation().getName() : null,
                m.getNewGrade() != null ? m.getNewGrade().getId() : null,
                m.getNewGrade() != null ? m.getNewGrade().getName() : null,
                m.getNewBasicSalary(),

                m.getEffectiveDate(),
                m.getReason(),
                m.getNotes(),
                m.getRequestedByUserId(),
                m.getRequestedAt(),
                m.getApprovedByUserId(),
                m.getApprovedAt(),
                m.getRejectedAt(),
                m.getRejectionReason(),
                m.getAppliedAt(),
                m.getCreatedAt()
        );
    }
}