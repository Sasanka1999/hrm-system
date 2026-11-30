package com.acme.hrm.asset.service;

import com.acme.hrm.asset.domain.Asset;
import com.acme.hrm.asset.domain.AssetAssignment;
import com.acme.hrm.asset.domain.AssetCategory;
import com.acme.hrm.asset.dto.*;
import com.acme.hrm.asset.repository.AssetAssignmentRepository;
import com.acme.hrm.asset.repository.AssetCategoryRepository;
import com.acme.hrm.asset.repository.AssetRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AssetService {

    private final AssetCategoryRepository categoryRepo;
    private final AssetRepository assetRepo;
    private final AssetAssignmentRepository assignmentRepo;
    private final CompanyRepository companyRepo;
    private final EmployeeRepository employeeRepo;
    private final CompanyService companyService;

    // ==================== CATEGORIES ====================
    @Transactional
    public AssetCategoryResponse createCategory(AssetCategoryRequest req) {
        AssetCategory cat = new AssetCategory();
        cat.setName(req.name());
        cat.setDescription(req.description());
        cat.setFields(req.fields());
        return mapCategory(categoryRepo.save(cat));
    }

    @Transactional(readOnly = true)
    public List<AssetCategoryResponse> getCategories() {
        return categoryRepo.findAll().stream()
                .filter(c -> !c.isDeleted())
                .map(this::mapCategory)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteCategory(Long id) {
        AssetCategory cat = categoryRepo.findById(id).orElseThrow(() -> new RuntimeException("Category not found"));
        cat.setDeleted(true);
        categoryRepo.save(cat);
    }

    // ==================== ASSETS ====================
    @Transactional
    public AssetResponse createAsset(AssetRequest req) {
        if (req.serialNumber() != null && !req.serialNumber().isBlank() && assetRepo.existsBySerialNumber(req.serialNumber())) {
            throw new RuntimeException("An asset with this Serial Number already exists.");
        }

        Asset asset = new Asset();
        asset.setCompany(companyRepo.findById(req.companyId()).orElseThrow(() -> new RuntimeException("Company not found")));
        asset.setCategory(categoryRepo.findById(req.categoryId()).orElseThrow(() -> new RuntimeException("Category not found")));
        asset.setAssetName(req.assetName());
        asset.setSerialNumber(req.serialNumber());
        asset.setStatus(req.status() != null ? req.status() : "AVAILABLE");
        asset.setDetails(req.details());

        int qty = req.totalQuantity() != null && req.totalQuantity() > 0 ? req.totalQuantity() : 1;
        asset.setTotalQuantity(qty);
        asset.setAvailableQuantity(qty);
        asset.setGroupAsset(req.isGroupAsset() != null ? req.isGroupAsset() : false);
        asset.setPurchaseDate(req.purchaseDate());
        asset.setNotes(req.notes());

        return mapAsset(assetRepo.save(asset));
    }

    @Transactional(readOnly = true)
    public List<AssetResponse> getAllAssets() {
        Set<Long> allowedCompanyIds = getAllowedCompanyIds();
        return assetRepo.findAll().stream()
                .filter(a -> !a.isDeleted())
                .filter(a -> a.isGroupAsset() || allowedCompanyIds == null || allowedCompanyIds.contains(a.getCompany().getId()))
                .map(this::mapAsset)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteAsset(Long id) {
        Asset asset = assetRepo.findById(id).orElseThrow(() -> new RuntimeException("Asset not found"));
        asset.setDeleted(true);
        assetRepo.save(asset);
    }

    // ==================== BULK UPLOAD ====================
    @Transactional
    public String bulkUploadAssets(MultipartFile file, Long companyId, Long categoryId) throws Exception {
        if (companyId == null || categoryId == null) throw new RuntimeException("Company and Category are required.");

        AssetCategory category = categoryRepo.findById(categoryId).orElseThrow(() -> new RuntimeException("Category not found"));
        int success = 0, failed = 0;
        StringBuilder errors = new StringBuilder();

        try (InputStream is = file.getInputStream(); Workbook workbook = new XSSFWorkbook(is)) {
            Sheet sheet = workbook.getSheetAt(0);
            Row headerRow = sheet.getRow(0);

            int assetNameIdx = -1, serialIdx = -1, qtyIdx = -1, empNoIdx = -1;
            List<String> dynamicFields = new ArrayList<>();
            List<Integer> dynamicFieldIndices = new ArrayList<>();

            for (Cell cell : headerRow) {
                String headerVal = getCellString(cell);
                if (headerVal == null) continue;
                if (headerVal.equalsIgnoreCase("Asset Name *")) assetNameIdx = cell.getColumnIndex();
                else if (headerVal.equalsIgnoreCase("Serial No")) serialIdx = cell.getColumnIndex();
                else if (headerVal.equalsIgnoreCase("Quantity *")) qtyIdx = cell.getColumnIndex();
                else if (headerVal.equalsIgnoreCase("Assigned Emp No")) empNoIdx = cell.getColumnIndex();
                else {
                    dynamicFields.add(headerVal);
                    dynamicFieldIndices.add(cell.getColumnIndex());
                }
            }

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;

                try {
                    String assetName = getCellString(row.getCell(assetNameIdx));
                    String serialNo = serialIdx != -1 ? getCellString(row.getCell(serialIdx)) : null;
                    int qty = qtyIdx != -1 && row.getCell(qtyIdx) != null ? (int) row.getCell(qtyIdx).getNumericCellValue() : 1;
                    String empNo = empNoIdx != -1 ? getCellString(row.getCell(empNoIdx)) : null;

                    if (assetName == null || assetName.isBlank()) throw new RuntimeException("Asset Name is required.");
                    if (serialNo != null && !serialNo.isBlank() && assetRepo.existsBySerialNumber(serialNo)) {
                        throw new RuntimeException("Serial Number already exists: " + serialNo);
                    }

                    StringBuilder detailsJson = new StringBuilder("{");
                    boolean hasDetails = false;
                    for (int j = 0; j < dynamicFields.size(); j++) {
                        String val = getCellString(row.getCell(dynamicFieldIndices.get(j)));
                        if (val != null && !val.isBlank()) {
                            if (hasDetails) detailsJson.append(",");
                            detailsJson.append("\"").append(dynamicFields.get(j)).append("\":\"").append(val).append("\"");
                            hasDetails = true;
                        }
                    }
                    detailsJson.append("}");
                    String finalDetails = hasDetails ? detailsJson.toString() : null;

                    Asset asset = new Asset();
                    asset.setCompany(companyRepo.findById(companyId).orElseThrow());
                    asset.setCategory(category);
                    asset.setAssetName(assetName);
                    asset.setSerialNumber(serialNo);
                    asset.setDetails(finalDetails);
                    asset.setTotalQuantity(qty);
                    asset.setAvailableQuantity(qty);
                    asset.setStatus("AVAILABLE");
                    Asset savedAsset = assetRepo.save(asset);

                    if (empNo != null && !empNo.isBlank()) {
                        Employee emp = employeeRepo.findByEmpNo(empNo).orElse(null);
                        if (emp != null) {
                            AssetAssignment assignment = new AssetAssignment();
                            assignment.setAsset(savedAsset);
                            assignment.setEmployee(emp);
                            assignment.setAssignedDate(LocalDate.now());
                            assignment.setStatus("ACTIVE");
                            assignment.setQuantityTaken(qty);
                            assignmentRepo.save(assignment);

                            savedAsset.setAvailableQuantity(0);
                            savedAsset.setStatus("ASSIGNED");
                            assetRepo.save(savedAsset);
                        } else {
                            errors.append("Row ").append(i + 1).append(": Employee not found by EmpNo: ").append(empNo).append("\n");
                        }
                    }

                    success++;
                } catch (Exception e) {
                    failed++;
                    errors.append("Row ").append(i + 1).append(": ").append(e.getMessage()).append("\n");
                }
            }
        }
        return "Success: " + success + ", Failed: " + failed + "\n" + errors;
    }

    public byte[] generateAssetTemplate(Long categoryId) throws Exception {
        AssetCategory category = categoryRepo.findById(categoryId).orElseThrow();

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Assets Template");
            Row header = sheet.createRow(0);
            int colIdx = 0;

            header.createCell(colIdx++).setCellValue("Asset Name *");
            header.createCell(colIdx++).setCellValue("Serial No");
            header.createCell(colIdx++).setCellValue("Quantity *");
            header.createCell(colIdx++).setCellValue("Assigned Emp No");

            List<String> dynamicFields = new ArrayList<>();
            if (category.getFields() != null && !category.getFields().isBlank()) {
                String fieldsStr = category.getFields().replace("[", "").replace("]", "").replace("\"", "");
                if (!fieldsStr.isBlank()) {
                    for (String f : fieldsStr.split(",")) {
                        dynamicFields.add(f.trim());
                        header.createCell(colIdx++).setCellValue(f.trim());
                    }
                }
            }

            Row sample = sheet.createRow(1);
            sample.createCell(0).setCellValue("Sample Asset");
            sample.createCell(1).setCellValue("SN-12345");
            sample.createCell(2).setCellValue(1);
            sample.createCell(3).setCellValue("EMP-001");

            for (int i = 0; i < dynamicFields.size(); i++) {
                sample.createCell(4 + i).setCellValue("Value for " + dynamicFields.get(i));
            }

            for (int i = 0; i <= colIdx; i++) sheet.autoSizeColumn(i);
            workbook.write(out);
            return out.toByteArray();
        }
    }

    private String getCellString(Cell cell) {
        if (cell == null) return null;
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue().trim();
            case NUMERIC -> String.valueOf((long) cell.getNumericCellValue());
            default -> null;
        };
    }

    // ==================== ASSIGNMENTS ====================
    @Transactional
    public AssetAssignmentResponse assignAsset(AssetAssignmentRequest req) {
        Asset asset = assetRepo.findById(req.assetId()).orElseThrow(() -> new RuntimeException("Asset not found"));
        int qty = req.quantityTaken() != null ? req.quantityTaken() : 1;

        if (asset.getAvailableQuantity() < qty) {
            throw new RuntimeException("Not enough stock available. Only " + asset.getAvailableQuantity() + " left.");
        }

        Employee emp = employeeRepo.findById(req.employeeId()).orElseThrow(() -> new RuntimeException("Employee not found"));

        AssetAssignment assignment = new AssetAssignment();
        assignment.setAsset(asset);
        assignment.setEmployee(emp);
        assignment.setAssignedDate(req.assignedDate());
        assignment.setStatus("ACTIVE");
        assignment.setQuantityTaken(qty);
        assignment.setNotes(req.notes());

        asset.setAvailableQuantity(asset.getAvailableQuantity() - qty);
        if (asset.getAvailableQuantity() == 0) asset.setStatus("ASSIGNED");
        assetRepo.save(asset);

        return mapAssignment(assignmentRepo.save(assignment));
    }

    @Transactional
    public AssetAssignmentResponse returnAsset(Long assignmentId) {
        AssetAssignment assignment = assignmentRepo.findById(assignmentId)
                .orElseThrow(() -> new RuntimeException("Assignment record not found"));

        if (!"ACTIVE".equals(assignment.getStatus())) throw new RuntimeException("Asset is already returned.");

        assignment.setStatus("RETURNED");
        assignment.setReturnedDate(LocalDate.now());

        Asset asset = assignment.getAsset();
        asset.setAvailableQuantity(asset.getAvailableQuantity() + assignment.getQuantityTaken());
        asset.setStatus("AVAILABLE");
        assetRepo.save(asset);

        return mapAssignment(assignmentRepo.save(assignment));
    }

    @Transactional(readOnly = true)
    public List<AssetAssignmentResponse> getEmployeeAssets(Long employeeId) {
        return assignmentRepo.findByEmployeeIdAndDeletedFalse(employeeId).stream()
                .map(this::mapAssignment)
                .collect(Collectors.toList());
    }

    // ==================== HELPERS ====================
    private Set<Long> getAllowedCompanyIds() {
        if (SecurityUtils.isSuperAdmin()) return null;
        List<CompanyResponse> allowed = companyService.getAllCompanies();
        return allowed.stream().map(CompanyResponse::id).collect(Collectors.toSet());
    }

    private AssetCategoryResponse mapCategory(AssetCategory c) {
        return new AssetCategoryResponse(c.getId(), c.getName(), c.getDescription(), c.getFields());
    }

    private AssetResponse mapAsset(Asset a) {
        Long currentEmpId = null;
        String currentEmpName = null;

        List<AssetAssignment> activeAssignments = assignmentRepo.findByAssetIdAndStatusAndDeletedFalse(a.getId(), "ACTIVE");
        if (!activeAssignments.isEmpty()) {
            Employee emp = activeAssignments.get(activeAssignments.size() - 1).getEmployee();
            currentEmpId = emp.getId();
            currentEmpName = emp.getFirstName() + " " + emp.getLastName();
        }

        return new AssetResponse(
                a.getId(), a.getCompany().getId(), a.getCompany().getName(),
                a.getCategory().getId(), a.getCategory().getName(),
                a.getAssetName(), a.getSerialNumber(), a.getStatus(),
                a.getTotalQuantity(), a.getAvailableQuantity(), a.isGroupAsset(),
                a.getDetails(),
                a.getPurchaseDate(), a.getNotes(),
                currentEmpId, currentEmpName
        );
    }

    private AssetAssignmentResponse mapAssignment(AssetAssignment a) {
        return new AssetAssignmentResponse(
                a.getId(), a.getAsset().getId(), a.getAsset().getAssetName(), a.getAsset().getSerialNumber(),
                a.getEmployee().getId(), a.getEmployee().getFirstName() + " " + a.getEmployee().getLastName(),
                a.getAssignedDate(), a.getReturnedDate(), a.getStatus(), a.getQuantityTaken(), a.getNotes()
        );
    }
}