package com.acme.hrm.announcement.service;

import com.acme.hrm.announcement.domain.Announcement;
import com.acme.hrm.announcement.dto.AnnouncementRequest;
import com.acme.hrm.announcement.dto.AnnouncementResponse;
import com.acme.hrm.announcement.repository.AnnouncementRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.repository.BranchRepository;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.repository.DepartmentRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnnouncementService {

    private final AnnouncementRepository announcementRepository;
    private final CompanyRepository companyRepository;
    private final BranchRepository branchRepository;
    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional
    public AnnouncementResponse create(AnnouncementRequest req) {
        // 🆕 Null Check: companyId එක අනිවාර්යයෙන් තියෙන්න ඕනේ
        if (req.companyId() == null) {
            throw new RuntimeException("Company ID is required to create a notice.");
        }

        Announcement a = new Announcement();
        a.setCompany(companyRepository.findById(req.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found with ID: " + req.companyId())));

        a.setTitle(req.title());
        a.setContent(req.content());
        a.setDocumentUrl(req.documentUrl()); // 🆕 Document URL
        a.setPriority(req.priority());
        a.setExpiryDate(req.expiryDate());
        a.setPopup(req.isPopup());

        if (req.targetBranchId() != null) {
            a.setTargetBranch(branchRepository.findById(req.targetBranchId()).orElse(null));
        }

        if (req.targetDepartmentId() != null) {
            a.setTargetDepartment(departmentRepository.findById(req.targetDepartmentId()).orElse(null));
        }

        return mapToResponse(announcementRepository.save(a));
    }

    @Transactional
    public void delete(Long id) {
        // 🆕 Null Check: ID එක null වෙන්න බෑ
        if (id == null) {
            throw new RuntimeException("Notice ID is required to delete.");
        }

        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notice not found with ID: " + id));

        a.setDeleted(true); // Soft Delete
        announcementRepository.save(a);
    }

    // HR/Admin ට ඔක්කොම බලන්න (companyId එක නැත්නම් Super Admin ට ඔක්කොම)
    @Transactional(readOnly = true)
    public List<AnnouncementResponse> getAllForAdmin(Long companyId) {
        List<Announcement> all;
        if (companyId != null) {
            all = announcementRepository.findByCompanyIdAndDeletedFalseOrderByCreatedAtDesc(companyId);
        } else {
            all = announcementRepository.findAll().stream()
                    .filter(a -> !a.isDeleted())
                    .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                    .toList();
        }
        return all.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    // Employee ට අදාළ ඒවා විතරක් Filter වෙලා එන්න ඕන (Expiry date එක ඉවර නැති ඒවා)
    @Transactional(readOnly = true)
    public List<AnnouncementResponse> getActiveForCurrentUser() {
        Long companyId = SecurityUtils.getCurrentCompanyId();
        if (companyId == null) return List.of();

        List<Announcement> activeAnnouncements = announcementRepository
                .findByCompanyIdAndExpiryDateGreaterThanEqualAndDeletedFalseOrderByCreatedAtDesc(companyId, LocalDate.now());

        // දැන් අපි බලමු මේ යූසර් ට අදාළ Branch / Dept එක මොකක්ද කියලා
        Long currentEmpId = SecurityUtils.getCurrentUser() != null ? SecurityUtils.getCurrentUser().getEmployeeId() : null;

        Long userBranchId = null;
        Long userDeptId = null;

        if (currentEmpId != null) {
            Employee emp = employeeRepository.findById(currentEmpId).orElse(null);
            if (emp != null) {
                userBranchId = emp.getBranch() != null ? emp.getBranch().getId() : null;
                userDeptId = emp.getDepartment() != null ? emp.getDepartment().getId() : null;
            }
        }

        final Long finalBranchId = userBranchId;
        final Long finalDeptId = userDeptId;

        // Filter Logic:
        // 1. හැමෝටම යවපු ඒවා (targetBranch == null && targetDept == null)
        // 2. මගේ Branch එකට යවපු ඒවා
        // 3. මගේ Dept එකට යවපු ඒවා
        return activeAnnouncements.stream()
                .filter(a -> {
                    if (a.getTargetBranch() == null && a.getTargetDepartment() == null) return true; // Global
                    if (a.getTargetBranch() != null && a.getTargetBranch().getId().equals(finalBranchId)) return true; // Branch match
                    if (a.getTargetDepartment() != null && a.getTargetDepartment().getId().equals(finalDeptId)) return true; // Dept match
                    return false;
                })
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // Popup වෙන්න ඕන ඒවා විතරක්
    @Transactional(readOnly = true)
    public List<AnnouncementResponse> getPopupsForCurrentUser() {
        return getActiveForCurrentUser().stream()
                .filter(AnnouncementResponse::isPopup)
                .toList();
    }

    private AnnouncementResponse mapToResponse(Announcement a) {
        return new AnnouncementResponse(
                a.getId(),
                a.getTitle(),
                a.getContent(),
                a.getDocumentUrl(), // 🆕 Document URL
                a.getPriority(),
                a.getTargetBranch() != null ? a.getTargetBranch().getId() : null,
                a.getTargetBranch() != null ? a.getTargetBranch().getName() : "All Branches",
                a.getTargetDepartment() != null ? a.getTargetDepartment().getId() : null,
                a.getTargetDepartment() != null ? a.getTargetDepartment().getName() : "All Departments",
                a.getExpiryDate(),
                a.isPopup(),
                a.getCreatedAt()
        );
    }
}