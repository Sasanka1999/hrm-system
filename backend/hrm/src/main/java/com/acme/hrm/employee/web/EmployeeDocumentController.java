package com.acme.hrm.employee.web;

import com.acme.hrm.employee.dto.DocumentResponse;
import com.acme.hrm.employee.dto.DocumentVerifyRequest;
import com.acme.hrm.employee.service.EmployeeDocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class EmployeeDocumentController {

    private final EmployeeDocumentService documentService;

    // ===== HR: List documents of an employee =====
    @GetMapping("/employee/{employeeId}")
    public List<DocumentResponse> getByEmployee(@PathVariable Long employeeId) {
        return documentService.getByEmployee(employeeId);
    }

    // ===== Employee: My own documents =====
    @GetMapping("/me")
    public List<DocumentResponse> getMyDocuments() {
        return documentService.getMyDocuments();
    }

    // ===== Upload (multipart) =====
    @PostMapping(
            value = "/employee/{employeeId}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public DocumentResponse upload(
            @PathVariable Long employeeId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("documentType") String documentType,
            @RequestParam(value = "documentName", required = false) String documentName,
            @RequestParam(value = "expiryDate", required = false) String expiryDate,
            @RequestParam(value = "notes", required = false) String notes
    ) throws Exception {
        return documentService.upload(employeeId, file, documentType, documentName, expiryDate, notes);
    }

    // ===== Upload own document =====
    @PostMapping(value = "/me", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DocumentResponse uploadMine(
            @RequestParam("file") MultipartFile file,
            @RequestParam("documentType") String documentType,
            @RequestParam(value = "documentName", required = false) String documentName,
            @RequestParam(value = "expiryDate", required = false) String expiryDate,
            @RequestParam(value = "notes", required = false) String notes
    ) throws Exception {
        Long employeeId = com.acme.hrm.security.service.SecurityUtils.getCurrentUser().getEmployeeId();
        if (employeeId == null) {
            throw new RuntimeException("User is not linked to an employee.");
        }
        return documentService.upload(employeeId, file, documentType, documentName, expiryDate, notes);
    }

    // ===== Verify / Unverify (HR) =====
    @PutMapping("/{id}/verify")
    public DocumentResponse verify(@PathVariable Long id, @RequestBody DocumentVerifyRequest request) {
        return documentService.verify(id, request);
    }

    // ===== Delete (soft) =====
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        documentService.delete(id);
    }
}