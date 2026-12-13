package com.acme.hrm.asset.web;

import com.acme.hrm.asset.dto.*;
import com.acme.hrm.asset.service.AssetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/assets")
@RequiredArgsConstructor
public class AssetController {

    private final AssetService assetService;

    // ---- Categories ----
    @PostMapping("/categories")
    public AssetCategoryResponse createCategory(@Valid @RequestBody AssetCategoryRequest req) {
        return assetService.createCategory(req);
    }

    @GetMapping("/categories")
    public List<AssetCategoryResponse> getCategories() {
        return assetService.getCategories();
    }

    @DeleteMapping("/categories/{id}")
    public void deleteCategory(@PathVariable Long id) {
        assetService.deleteCategory(id);
    }

    // ---- Assets ----
    @PostMapping
    public AssetResponse createAsset(@Valid @RequestBody AssetRequest req) {
        return assetService.createAsset(req);
    }

    @GetMapping("/employees")
    public List<AssetEmployeeOptionDto> getAssetEmployees() {
        return assetService.getAssetEmployees();
    }
    @GetMapping
    public List<AssetResponse> getAllAssets() {
        return assetService.getAllAssets();
    }

    @DeleteMapping("/{id}")
    public void deleteAsset(@PathVariable Long id) {
        assetService.deleteAsset(id);
    }

    // ==================== BULK UPLOAD ====================

    @PostMapping("/bulk-upload")
    public ResponseEntity<String> bulkUploadAssets(
            @RequestParam("file") MultipartFile file,
            @RequestParam("companyId") Long companyId,
            @RequestParam("categoryId") Long categoryId) {
        try {
            String result = assetService.bulkUploadAssets(file, companyId, categoryId);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error: " + e.getMessage());
        }
    }

    @GetMapping("/bulk-upload/template")
    public ResponseEntity<byte[]> downloadAssetTemplate(@RequestParam("categoryId") Long categoryId) {
        try {
            byte[] template = assetService.generateAssetTemplate(categoryId);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=Asset_Bulk_Upload_Template.xlsx")
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(template);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}/repair")
    public AssetResponse repairAsset(@PathVariable Long id) {
        return assetService.repairAsset(id);
    }
    // ---- Assignments ----
    @PostMapping("/assign")
    public AssetAssignmentResponse assignAsset(@Valid @RequestBody AssetAssignmentRequest req) {
        return assetService.assignAsset(req);
    }

    @PutMapping("/return/{assignmentId}")
    public AssetAssignmentResponse returnAsset(
            @PathVariable Long assignmentId,
            @RequestBody(required = false) AssetReturnRequest req) {
        return assetService.returnAsset(assignmentId, req);
    }

    @PutMapping("/transfer/{assignmentId}")
    public AssetAssignmentResponse transferAsset(
            @PathVariable Long assignmentId,
            @RequestBody AssetTransferRequest req) {
        return assetService.transferAsset(assignmentId, req);
    }

    @GetMapping("/{assetId}/history")
    public List<AssetAssignmentResponse> getAssetHistory(@PathVariable Long assetId) {
        return assetService.getAssetHistory(assetId);
    }

    @GetMapping("/employee/{employeeId}")
    public List<AssetAssignmentResponse> getEmployeeAssets(@PathVariable Long employeeId) {
        return assetService.getEmployeeAssets(employeeId);
    }
}

