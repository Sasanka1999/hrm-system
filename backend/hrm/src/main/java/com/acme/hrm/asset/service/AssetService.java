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
import com.acme.hrm.organization.domain.Company;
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
import java.util.HashSet;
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
    public List<AssetEmployeeOptionDto> getAssetEmployees() {
        Set<Long> allowedCompanyIds = getAllowedCompanyIds();

        return employeeRepo.findAll().stream()
                .filter(e -> !e.isDeleted())
                .filter(e -> e.getCompany() != null)
                .filter(e -> allowedCompanyIds == null
                        || allowedCompanyIds.contains(e.getCompany().getId()))
                .map(e -> new AssetEmployeeOptionDto(
                        e.getId(),
                        e.getFirstName(),
                        e.getLastName(),
                        e.getEmpNo(),
                        e.getCompany().getId(),
                        e.getBranch() != null ? e.getBranch().getId() : null,
                        e.getDepartment() != null ? e.getDepartment().getId() : null
                ))
                .toList();
    }
    @Transactional(readOnly = true)
    public List<AssetResponse> getAllAssets() {
        Set<Long> allowedCompanyIds = getAllowedCompanyIds();
        return assetRepo.findAll().stream()
                .filter(a -> !a.isDeleted())
                .filter(a -> allowedCompanyIds == null || allowedCompanyIds.contains(a.getCompany().getId()))
                .map(this::mapAsset)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteAsset(Long id) {
        Asset asset = assetRepo.findById(id).orElseThrow(() -> new RuntimeException("Asset not found"));
        if (assignmentRepo.countByAssetIdAndStatusAndDeletedFalse(id, "ACTIVE") > 0) {
            throw new RuntimeException("Cannot delete an asset with active employee assignments.");
        }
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
        Asset asset = assetRepo.findById(req.assetId())
                .orElseThrow(() -> new RuntimeException("Asset not found"));

        assertAssetAccess(asset);

        int qty = req.quantityTaken() != null ? req.quantityTaken() : 1;
        if (qty <= 0) throw new RuntimeException("Quantity must be greater than zero.");

        if (!asset.isGroupAsset() && qty != 1) {
            throw new RuntimeException("Individual assets can only be assigned one at a time.");
        }

        if (asset.getAvailableQuantity() < qty) {
            throw new RuntimeException("Not enough stock available. Only " + asset.getAvailableQuantity() + " left.");
        }

        Employee emp = employeeRepo.findById(req.employeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        assertEmployeeAccess(emp);


        if (!asset.isGroupAsset() &&
                !assignmentRepo.findByAssetIdAndStatusAndDeletedFalse(asset.getId(), "ACTIVE").isEmpty()) {
            throw new RuntimeException("This individual asset is already assigned.");
        }

        AssetAssignment assignment = new AssetAssignment();
        assignment.setAsset(asset);
        assignment.setEmployee(emp);
        assignment.setAssignedDate(req.assignedDate() != null ? req.assignedDate() : LocalDate.now());
        assignment.setStatus("ACTIVE");
        assignment.setQuantityTaken(qty);
        assignment.setNotes(req.notes());

        asset.setAvailableQuantity(asset.getAvailableQuantity() - qty);
        assignmentRepo.save(assignment);
        updateAssetStatus(asset);
        assetRepo.save(asset);

        return mapAssignment(assignment);
    }

    @Transactional
    public AssetAssignmentResponse returnAsset(Long assignmentId) {
        return returnAsset(assignmentId, null);
    }

    @Transactional
    public AssetAssignmentResponse returnAsset(Long assignmentId, AssetReturnRequest req) {
        AssetAssignment assignment = assignmentRepo.findById(assignmentId)
                .orElseThrow(() -> new RuntimeException("Assignment record not found"));

        if (!"ACTIVE".equals(assignment.getStatus())) {
            throw new RuntimeException("Asset is not currently assigned.");
        }

        Asset asset = assignment.getAsset();
        assertAssetAccess(asset);

        String condition = req == null || req.condition() == null || req.condition().isBlank()
                ? "GOOD" : req.condition().trim().toUpperCase();

        if (!List.of("GOOD", "DAMAGED", "LOST").contains(condition)) {
            throw new RuntimeException("Condition must be GOOD, DAMAGED or LOST.");
        }

        LocalDate returnedDate = req == null || req.returnedDate() == null
                ? LocalDate.now() : req.returnedDate();

        int qty = assignment.getQuantityTaken();

        assignment.setStatus("RETURNED");
        assignment.setReturnedDate(returnedDate);
        assignment.setReturnCondition(condition);
        assignment.setReturnRemarks(req == null ? null : req.remarks());

        if ("GOOD".equals(condition)) {
            asset.setAvailableQuantity(asset.getAvailableQuantity() + qty);
        } else if ("DAMAGED".equals(condition)) {
            asset.setMaintenanceQuantity(asset.getMaintenanceQuantity() + qty);
        } else {
            asset.setLostQuantity(asset.getLostQuantity() + qty);
        }

        // Save assignment first so active-assignment count is correct.
        assignmentRepo.save(assignment);
        updateAssetStatus(asset);
        assetRepo.save(asset);

        return mapAssignment(assignment);
    }

    @Transactional
    public AssetAssignmentResponse transferAsset(Long assignmentId, AssetTransferRequest req) {
        if (req == null || req.employeeId() == null) {
            throw new RuntimeException("Target employee is required.");
        }

        AssetAssignment oldAssignment = assignmentRepo.findById(assignmentId)
                .orElseThrow(() -> new RuntimeException("Assignment record not found"));

        if (!"ACTIVE".equals(oldAssignment.getStatus())) {
            throw new RuntimeException("Only active assignments can be transferred.");
        }

        Asset asset = oldAssignment.getAsset();
        assertAssetAccess(asset);

        Employee newEmployee = employeeRepo.findById(req.employeeId())
                .orElseThrow(() -> new RuntimeException("Target employee not found."));

        assertEmployeeAccess(newEmployee);


        if (newEmployee.getId().equals(oldAssignment.getEmployee().getId())) {
            throw new RuntimeException("Asset is already assigned to this employee.");
        }

        if (!asset.isGroupAsset() &&
                !assignmentRepo.findByAssetIdAndStatusAndDeletedFalse(asset.getId(), "ACTIVE").isEmpty()) {
            // The existing active assignment is the one being transferred.
            // No second active assignment is created for the same individual asset.
        }

        LocalDate transferDate = req.transferDate() == null
                ? LocalDate.now() : req.transferDate();

        oldAssignment.setStatus("TRANSFERRED");
        oldAssignment.setReturnedDate(transferDate);
        oldAssignment.setTransferredToEmployee(newEmployee);
        oldAssignment.setTransferredDate(transferDate);
        if (req.notes() != null && !req.notes().isBlank()) {
            oldAssignment.setReturnRemarks(req.notes());
        }
        assignmentRepo.save(oldAssignment);

        AssetAssignment newAssignment = new AssetAssignment();
        newAssignment.setAsset(asset);
        newAssignment.setEmployee(newEmployee);
        newAssignment.setAssignedDate(transferDate);
        newAssignment.setStatus("ACTIVE");
        newAssignment.setQuantityTaken(oldAssignment.getQuantityTaken());
        newAssignment.setNotes(req.notes());

        return mapAssignment(assignmentRepo.save(newAssignment));
    }
    @Transactional(readOnly = true)
    public List<AssetAssignmentResponse> getAssetHistory(Long assetId) {
        Asset asset = assetRepo.findById(assetId)
                .orElseThrow(() -> new RuntimeException("Asset not found."));
        assertAssetAccess(asset);

        return assignmentRepo.findByAssetIdAndDeletedFalseOrderByAssignedDateDesc(assetId)
                .stream()
                .map(this::mapAssignment)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AssetAssignmentResponse> getEmployeeAssets(Long employeeId) {
        Employee employee = employeeRepo.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found."));
        assertEmployeeAccess(employee);

        return assignmentRepo.findByEmployeeIdAndDeletedFalse(employeeId).stream()
                .filter(a -> {
                    try {
                        assertAssetAccess(a.getAsset());
                        return true;
                    } catch (RuntimeException ex) {
                        return false;
                    }
                })
                .map(this::mapAssignment)
                .collect(Collectors.toList());
    }
    @Transactional
    public AssetResponse repairAsset(Long assetId) {
        Asset asset = assetRepo.findById(assetId)
                .orElseThrow(() -> new RuntimeException("Asset not found"));

        assertAssetAccess(asset);

        if (asset.getMaintenanceQuantity() == null || asset.getMaintenanceQuantity() <= 0) {
            throw new RuntimeException("No maintenance stock available.");
        }

        asset.setAvailableQuantity(
                asset.getAvailableQuantity() + asset.getMaintenanceQuantity()
        );
        asset.setMaintenanceQuantity(0);

        updateAssetStatus(asset);
        assetRepo.save(asset);

        return mapAsset(asset);
    }
    private void updateAssetStatus(Asset asset) {
        if ("RETIRED".equals(asset.getStatus())) return;

        long active = assignmentRepo.countByAssetIdAndStatusAndDeletedFalse(asset.getId(), "ACTIVE");

        if (asset.getAvailableQuantity() > 0) {
            asset.setStatus("AVAILABLE");
        } else if (active > 0) {
            asset.setStatus("ASSIGNED");
        } else if (asset.getMaintenanceQuantity() > 0) {
            asset.setStatus("MAINTENANCE");
        } else if (asset.getLostQuantity() > 0) {
            asset.setStatus("LOST");
        } else {
            asset.setStatus("AVAILABLE");
        }
    }
    // ==================== HELPERS ====================
    private Set<Long> getAllowedCompanyIds() {
        if (SecurityUtils.isSuperAdmin()) return null;

        var user = SecurityUtils.getCurrentUser();
        if (user != null &&
                (user.hasRole("ASSET_MANAGER") || user.hasRole("IT_ASSET_MANAGER"))) {
            Long rootCompanyId = user.getCompanyId();
            if (rootCompanyId == null) {
                throw new RuntimeException("Asset manager has no company assigned.");
            }

            Set<Long> ids = new HashSet<>();
            collectCompanyTree(rootCompanyId, ids);
            return ids;
        }

        List<CompanyResponse> allowed = companyService.getAllCompanies();
        return allowed.stream().map(CompanyResponse::id).collect(Collectors.toSet());
    }

    private void collectCompanyTree(Long companyId, Set<Long> ids) {
        if (!ids.add(companyId)) return;

        for (Company child : companyRepo.findByParentCompanyId(companyId)) {
            collectCompanyTree(child.getId(), ids);
        }
    }

    private void assertAssetAccess(Asset asset) {
        Set<Long> allowed = getAllowedCompanyIds();
        if (allowed != null && !allowed.contains(asset.getCompany().getId())) {
            throw new RuntimeException("You do not have access to this company's asset.");
        }
    }

    private void assertEmployeeAccess(Employee employee) {
        Set<Long> allowed = getAllowedCompanyIds();
        if (allowed != null && !allowed.contains(employee.getCompany().getId())) {
            throw new RuntimeException("You do not have access to this employee.");
        }
    }

    private void validateAssignmentCompany(Asset asset, Employee employee) {
        if (!asset.isGroupAsset() &&
                !asset.getCompany().getId().equals(employee.getCompany().getId())) {
            throw new RuntimeException("Individual assets can only be assigned to employees of the owning company.");
        }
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
                a.getAssignedDate(), a.getReturnedDate(), a.getStatus(), a.getQuantityTaken(), a.getNotes(),
                a.getReturnCondition(), a.getReturnRemarks(),
                a.getTransferredToEmployee() == null ? null : a.getTransferredToEmployee().getId(),
                a.getTransferredToEmployee() == null ? null :
                        a.getTransferredToEmployee().getFirstName() + " " + a.getTransferredToEmployee().getLastName(),
                a.getTransferredDate()
        );
    }
}

