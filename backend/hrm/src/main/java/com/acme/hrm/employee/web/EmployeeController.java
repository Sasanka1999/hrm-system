package com.acme.hrm.employee.web;

import com.acme.hrm.employee.dto.BulkUploadResponse;
import com.acme.hrm.employee.dto.EmployeeBasicDto;
import com.acme.hrm.employee.dto.EmployeeRequest;
import com.acme.hrm.employee.dto.EmployeeResponse;
import com.acme.hrm.employee.service.EmployeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map; // 🆕 මේක තමයි අඩු වෙලා තිබුණේ

@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;

    @GetMapping
    public List<EmployeeResponse> getAll() {
        return employeeService.getAll();
    }

    @GetMapping("/{id}")
    public EmployeeResponse getById(@PathVariable Long id) {
        return employeeService.getById(id);
    }

    @PostMapping
    public EmployeeResponse create(@RequestBody EmployeeRequest request) {
        return employeeService.create(request);
    }

    @PutMapping("/{id}")
    public EmployeeResponse update(@PathVariable Long id, @RequestBody EmployeeRequest request) {
        return employeeService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        employeeService.delete(id);
    }

    // 🆕 Resignation Endpoint එක
    @PutMapping("/{id}/resign")
    public EmployeeResponse resign(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String reason = payload.get("reason");
        LocalDate lastWorkingDate = LocalDate.parse(payload.get("lastWorkingDate"));
        return employeeService.resignEmployee(id, reason, lastWorkingDate);
    }

    // ===== Bulk Upload =====
    @PostMapping("/bulk-upload")
    public BulkUploadResponse bulkUpload(
            @RequestParam("companyId") Long companyId,
            @RequestParam("file") MultipartFile file) throws IOException {
        return employeeService.bulkUpload(companyId, file);
    }

    @GetMapping("/bulk-upload/template")
    public ResponseEntity<byte[]> downloadTemplate() throws IOException {
        byte[] excelData = employeeService.generateBulkUploadTemplate();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDispositionFormData("attachment", "Employee_Bulk_Upload_Template.xlsx");

        return ResponseEntity.ok()
                .headers(headers)
                .body(excelData);
    }

    @PutMapping("/{id}/rejoin")
    public EmployeeResponse rejoin(@PathVariable Long id) {
        return employeeService.rejoinEmployee(id);
    }

    // 🆕 Users Sync කරන්න API එක (අලුතෙන්)
    @PostMapping("/sync-users")
    public ResponseEntity<String> syncUsers() {
        return ResponseEntity.ok(employeeService.syncAllUsers());
    }

    // 🆕 Covering person dropdown එකට — auth එක තියෙන හැම කෙනෙකුටම access
    @GetMapping("/basic-list")
    public List<EmployeeBasicDto> getBasicEmployeeList() {
        return employeeService.getBasicEmployeeList();
    }
}