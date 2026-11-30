package com.acme.hrm.employee.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeDocument;
import com.acme.hrm.employee.dto.DocumentResponse;
import com.acme.hrm.employee.dto.DocumentVerifyRequest;
import com.acme.hrm.employee.repository.EmployeeDocumentRepository;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class EmployeeDocumentService {

    private final EmployeeDocumentRepository documentRepository;
    private final EmployeeRepository employeeRepository;
    private final CompanyService companyService; // 🆕 Inject කරගන්නවා

    private static final String UPLOAD_DIR = "uploads/documents";

    // ============================================================
    // 🆕 SECURITY CHECK HELPER
    // ============================================================
    private void validateEmployeeAccess(Long employeeId) {
        if (SecurityUtils.isSuperAdmin()) return;

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        boolean hasAccess = allowedCompanies.stream()
                .anyMatch(c -> c.id().equals(employee.getCompany().getId()));

        if (!hasAccess) {
            throw new RuntimeException("Access Denied: You do not have permission to access this employee's documents.");
        }
    }

    // ============================================================
    // UPLOAD + SAVE
    // ============================================================
    @Transactional
    public DocumentResponse upload(
            Long employeeId,
            MultipartFile file,
            String documentType,
            String documentName,
            String expiryDate,
            String notes
    ) throws IOException {

        validateEmployeeAccess(employeeId); // 🆕 Check

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("File is required");
        }

        // Save file to disk
        String savedUrl = saveFile(file, employeeId);

        // Parse expiry
        LocalDate expiry = null;
        if (expiryDate != null && !expiryDate.isBlank()) {
            try {
                expiry = LocalDate.parse(expiryDate);
            } catch (DateTimeParseException e) {
                throw new RuntimeException("Invalid expiry date format (use YYYY-MM-DD)");
            }
        }

        EmployeeDocument doc = EmployeeDocument.builder()
                .employee(employee)
                .documentType(documentType)
                .documentName(documentName != null && !documentName.isBlank()
                        ? documentName
                        : file.getOriginalFilename())
                .fileUrl(savedUrl)
                .fileName(file.getOriginalFilename())
                .fileSize(file.getSize())
                .contentType(file.getContentType())
                .expiryDate(expiry)
                .verified(false)
                .notes(notes)
                .build();

        EmployeeDocument saved = documentRepository.save(doc);
        return mapToResponse(saved);
    }

    // ============================================================
    // GET BY EMPLOYEE
    // ============================================================
    @Transactional(readOnly = true)
    public List<DocumentResponse> getByEmployee(Long employeeId) {
        validateEmployeeAccess(employeeId); // 🆕 Check

        return documentRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId)
                .stream().map(this::mapToResponse).toList();
    }

    // ============================================================
    // GET MY DOCUMENTS
    // ============================================================
    @Transactional(readOnly = true)
    public List<DocumentResponse> getMyDocuments() {
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) {
            throw new RuntimeException("User is not linked to an employee.");
        }
        return getByEmployee(employeeId);
    }

    // ============================================================
    // VERIFY / UNVERIFY
    // ============================================================
    @Transactional
    public DocumentResponse verify(Long id, DocumentVerifyRequest request) {
        EmployeeDocument doc = documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        validateEmployeeAccess(doc.getEmployee().getId()); // 🆕 Check

        doc.setVerified(request.verified());
        if (request.verified()) {
            doc.setVerifiedBy(SecurityUtils.getCurrentUser().getUsername());
            doc.setVerifiedAt(LocalDateTime.now());
        } else {
            doc.setVerifiedBy(null);
            doc.setVerifiedAt(null);
        }
        if (request.notes() != null) {
            doc.setNotes(request.notes());
        }
        return mapToResponse(documentRepository.save(doc));
    }

    // ============================================================
    // DELETE (soft)
    // ============================================================
    @Transactional
    public void delete(Long id) {
        EmployeeDocument doc = documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        validateEmployeeAccess(doc.getEmployee().getId()); // 🆕 Check

        doc.setDeleted(true);
        documentRepository.save(doc);
    }

    // ============================================================
    // FILE STORAGE
    // ============================================================
    private String saveFile(MultipartFile file, Long employeeId) throws IOException {
        Path dirPath = Paths.get(UPLOAD_DIR, String.valueOf(employeeId));
        Files.createDirectories(dirPath);

        String original = file.getOriginalFilename() == null
                ? "file" : file.getOriginalFilename();
        // sanitize filename
        original = original.replaceAll("[^a-zA-Z0-9._-]", "_");
        String fileName = UUID.randomUUID() + "_" + original;

        Path targetPath = dirPath.resolve(fileName);
        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

        // URL path served by Spring static handler
        return "/uploads/documents/" + employeeId + "/" + fileName;
    }

    // ============================================================
    // MAPPER
    // ============================================================
    private DocumentResponse mapToResponse(EmployeeDocument d) {
        return new DocumentResponse(
                d.getId(),
                d.getEmployee().getId(),
                d.getEmployee().getFirstName() + " " + d.getEmployee().getLastName(),
                d.getEmployee().getEmpNo(),
                d.getDocumentType(),
                d.getDocumentName(),
                d.getFileUrl(),
                d.getFileName(),
                d.getFileSize(),
                d.getContentType(),
                d.getExpiryDate(),
                d.isVerified(),
                d.getVerifiedBy(),
                d.getVerifiedAt(),
                d.getNotes(),
                d.getCreatedAt()
        );
    }
}