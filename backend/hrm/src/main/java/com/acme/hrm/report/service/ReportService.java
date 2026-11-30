package com.acme.hrm.report.service;

import com.acme.hrm.asset.domain.Asset;
import com.acme.hrm.asset.domain.AssetAssignment;
import com.acme.hrm.asset.repository.AssetAssignmentRepository;
import com.acme.hrm.asset.repository.AssetRepository;
import com.acme.hrm.attendance.domain.Attendance;
import com.acme.hrm.attendance.domain.Holiday;
import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.attendance.repository.HolidayRepository;
import com.acme.hrm.common.persistence.AuditLog;
import com.acme.hrm.common.persistence.AuditLogRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeBankDetail;
import com.acme.hrm.employee.domain.EmployeeSkill;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.fleet.domain.VehicleTrip;
import com.acme.hrm.fleet.dto.FleetReportDto;
import com.acme.hrm.fleet.repository.VehicleTripRepository;
import com.acme.hrm.fleet.service.FleetReportService;
import com.acme.hrm.leave.domain.LeaveBalance;
import com.acme.hrm.leave.domain.LeaveRequest;
import com.acme.hrm.leave.repository.LeaveBalanceRepository;
import com.acme.hrm.leave.repository.LeaveRequestRepository;
import com.acme.hrm.payroll.domain.OvertimeEntry;
import com.acme.hrm.payroll.domain.Payslip;
import com.acme.hrm.payroll.repository.OvertimeEntryRepository;
import com.acme.hrm.payroll.repository.PayslipRepository;
import com.acme.hrm.report.dto.ReportRequest;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final EmployeeRepository employeeRepository;
    private final AttendanceRepository attendanceRepository;
    private final LeaveBalanceRepository leaveBalanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final PayslipRepository payslipRepository;
    private final OvertimeEntryRepository overtimeEntryRepository;
    private final AssetAssignmentRepository assetAssignmentRepository;
    private final AssetRepository assetRepository;
    private final HolidayRepository holidayRepository;
    private final AuditLogRepository auditLogRepository;
    private final FleetReportService fleetReportService;
    private final VehicleTripRepository vehicleTripRepository;

    // =========================================================================
    // 🎯 1. EXCEL REPORT GENERATOR
    // =========================================================================
    @Transactional(readOnly = true)
    public ByteArrayInputStream generateExcelReport(ReportRequest req) throws IOException {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet(req.reportType().replaceAll("[^a-zA-Z0-9]", "_"));

            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.INDIGO.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            List<Map<String, String>> data = generatePreviewData(req);

            if (!data.isEmpty()) {
                Row headerRow = sheet.createRow(0);
                int colIdx = 0;
                for (String key : data.get(0).keySet()) {
                    // Excel එකටත් Lat/Lng අවශ්‍ය නැති නිසා ඒවා අයින් කරමු (optional)
                    if (key.contains("Lat") || key.contains("Lng")) continue;

                    Cell cell = headerRow.createCell(colIdx++);
                    cell.setCellValue(key);
                    cell.setCellStyle(headerStyle);
                }

                int rowIdx = 1;
                for (Map<String, String> rowData : data) {
                    Row row = sheet.createRow(rowIdx++);
                    int cellIdx = 0;
                    for (Map.Entry<String, String> entry : rowData.entrySet()) {
                        if (entry.getKey().contains("Lat") || entry.getKey().contains("Lng")) continue;
                        row.createCell(cellIdx++).setCellValue(entry.getValue());
                    }
                }

                // Auto-size columns based on header count
                int totalCols = 0;
                for (String key : data.get(0).keySet()) {
                    if (!key.contains("Lat") && !key.contains("Lng")) totalCols++;
                }
                for (int i = 0; i < totalCols; i++) {
                    sheet.autoSizeColumn(i);
                }
            }

            workbook.write(out);
            return new ByteArrayInputStream(out.toByteArray());
        }
    }

    // =========================================================================
    // 🎯 2. PREVIEW DATA GENERATOR (සියලු Reports සඳහා)
    // =========================================================================
    @Transactional(readOnly = true)
    public List<Map<String, String>> generatePreviewData(ReportRequest req) {
        List<Map<String, String>> previewData = new ArrayList<>();
        List<Employee> filteredEmployees = filterEmployees(req);
        Set<Long> empIds = filteredEmployees.stream().map(Employee::getId).collect(Collectors.toSet());

        LocalDate fromDate = req.fromDate();
        LocalDate toDate = req.toDate();

        // Audit සහ Login reports වලට employee filter එක අවශ්‍ය නැහැ
        boolean isSystemReport = req.reportType().equals("System Audit Logs") || req.reportType().equals("Login History");

        if (empIds.isEmpty() && !isSystemReport) {
            return previewData;
        }

        switch (req.reportType()) {
            // ==========================================
            // 🏢 HR REPORTS
            // ==========================================
            case "Staff Profile":
                for (Employee emp : filteredEmployees) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", emp.getEmpNo());
                    row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                    row.put("Email", emp.getEmail() != null ? emp.getEmail() : "-");
                    row.put("Mobile", emp.getMobile() != null ? emp.getMobile() : "-");
                    row.put("Designation", emp.getDesignation() != null ? emp.getDesignation().getName() : "-");
                    row.put("Department", emp.getDepartment() != null ? emp.getDepartment().getName() : "-");
                    row.put("Branch", emp.getBranch() != null ? emp.getBranch().getName() : "-");
                    previewData.add(row);
                }
                break;

            case "Staff Demographics":
                for (Employee emp : filteredEmployees) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", emp.getEmpNo());
                    row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                    row.put("Gender", emp.getGender() != null ? emp.getGender().name() : "-");
                    String ageStr = "-";
                    if (emp.getDateOfBirth() != null) {
                        ageStr = String.valueOf(Period.between(emp.getDateOfBirth(), LocalDate.now()).getYears());
                    }
                    row.put("Age", ageStr);
                    row.put("Marital Status", emp.getMaritalStatus() != null ? emp.getMaritalStatus().name() : "-");
                    row.put("Designation", emp.getDesignation() != null ? emp.getDesignation().getName() : "-");
                    previewData.add(row);
                }
                break;

            case "Staff Skills":
                for (Employee emp : filteredEmployees) {
                    if (emp.getSkills() != null && !emp.getSkills().isEmpty()) {
                        for (EmployeeSkill skill : emp.getSkills()) {
                            Map<String, String> row = new LinkedHashMap<>();
                            row.put("Emp No", emp.getEmpNo());
                            row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                            row.put("Skill", skill.getSkillName());
                            row.put("Proficiency", skill.getProficiency() != null ? skill.getProficiency() : "-");
                            row.put("Years of Exp", skill.getYearsOfExperience() != null ? skill.getYearsOfExperience().toString() : "-");
                            previewData.add(row);
                        }
                    } else {
                        Map<String, String> row = new LinkedHashMap<>();
                        row.put("Emp No", emp.getEmpNo());
                        row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                        row.put("Skill", "-");
                        row.put("Proficiency", "-");
                        row.put("Years of Exp", "-");
                        previewData.add(row);
                    }
                }
                break;

            case "Birthday List":
                int targetMonth = fromDate.getMonthValue();
                for (Employee emp : filteredEmployees) {
                    if (emp.getDateOfBirth() != null && emp.getDateOfBirth().getMonthValue() == targetMonth) {
                        Map<String, String> row = new LinkedHashMap<>();
                        row.put("Emp No", emp.getEmpNo());
                        row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                        row.put("Date of Birth", emp.getDateOfBirth().toString());
                        row.put("Birthday", emp.getDateOfBirth().getDayOfMonth() + " " + emp.getDateOfBirth().getMonth().name());
                        previewData.add(row);
                    }
                }
                break;

            case "Contract Expiry":
                for (Employee emp : filteredEmployees) {
                    if (emp.getDateOfJoining() != null) {
                        LocalDate expiry = emp.getDateOfJoining().plusYears(1);
                        if (!expiry.isBefore(fromDate) && !expiry.isAfter(toDate)) {
                            Map<String, String> row = new LinkedHashMap<>();
                            row.put("Emp No", emp.getEmpNo());
                            row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                            row.put("Joined Date", emp.getDateOfJoining().toString());
                            row.put("Expiry Date", expiry.toString());
                            row.put("Days Remaining", String.valueOf(Period.between(LocalDate.now(), expiry).getDays()));
                            previewData.add(row);
                        }
                    }
                }
                break;

            case "Staff Bank Information":
                for (Employee emp : filteredEmployees) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", emp.getEmpNo());
                    row.put("Name", emp.getFirstName() + " " + emp.getLastName());

                    String bankName = "-";
                    String accountNo = "-";
                    if (emp.getBankDetails() != null && !emp.getBankDetails().isEmpty()) {
                        EmployeeBankDetail bank = emp.getBankDetails().get(0);
                        bankName = bank.getBankName() != null ? bank.getBankName() : "-";
                        accountNo = bank.getAccountNumber() != null ? bank.getAccountNumber() : "-";
                    }
                    row.put("Bank", bankName);
                    row.put("Account No", accountNo);
                    previewData.add(row);
                }
                break;

            // ==========================================
            // ⏰ ATTENDANCE REPORTS
            // ==========================================
            case "Daily Absent Report":
                List<Holiday> holidays = holidayRepository.findByHolidayDateBetween(fromDate, toDate);
                Set<LocalDate> holidayDates = holidays.stream().map(Holiday::getHolidayDate).collect(Collectors.toSet());

                for (LocalDate date = fromDate; !date.isAfter(toDate); date = date.plusDays(1)) {
                    final LocalDate currentDate = date;

                    if (currentDate.getDayOfWeek() == DayOfWeek.SUNDAY) continue;
                    if (holidayDates.contains(currentDate)) continue;

                    List<Attendance> dailyAttendances = attendanceRepository.findAll().stream()
                            .filter(a -> a.getPunchTime().toLocalDate().equals(currentDate))
                            .toList();

                    Set<Long> presentEmpIds = dailyAttendances.stream()
                            .map(a -> a.getEmployee().getId())
                            .collect(Collectors.toSet());

                    for (Employee emp : filteredEmployees) {
                        if (!presentEmpIds.contains(emp.getId())) {
                            Map<String, String> row = new LinkedHashMap<>();
                            row.put("Date", currentDate.toString());
                            row.put("Emp No", emp.getEmpNo());
                            row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                            row.put("Department", emp.getDepartment() != null ? emp.getDepartment().getName() : "-");
                            row.put("Status", "ABSENT");
                            previewData.add(row);
                        }
                    }
                }
                break;

            case "Attendance Register":
                List<Attendance> rangeAttendances = attendanceRepository.findAll().stream()
                        .filter(a -> !a.getPunchTime().toLocalDate().isBefore(fromDate) && !a.getPunchTime().toLocalDate().isAfter(toDate))
                        .filter(a -> empIds.contains(a.getEmployee().getId()))
                        .toList();

                Map<String, List<Attendance>> groupedAtts = rangeAttendances.stream()
                        .collect(Collectors.groupingBy(a -> a.getEmployee().getId() + "_" + a.getPunchTime().toLocalDate()));

                for (Map.Entry<String, List<Attendance>> entry : groupedAtts.entrySet()) {
                    List<Attendance> punches = entry.getValue();
                    punches.sort(Comparator.comparing(Attendance::getPunchTime));

                    Employee emp = punches.get(0).getEmployee();
                    String dateStr = punches.get(0).getPunchTime().toLocalDate().toString();

                    String firstIn = punches.stream().filter(p -> "IN".equals(p.getPunchType())).map(p -> p.getPunchTime().toLocalTime().toString()).findFirst().orElse("-");
                    String lastOut = punches.stream().filter(p -> "OUT".equals(p.getPunchType())).map(p -> p.getPunchTime().toLocalTime().toString()).reduce((first, second) -> second).orElse("-");

                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Date", dateStr);
                    row.put("Emp No", emp.getEmpNo());
                    row.put("Name", emp.getFirstName() + " " + emp.getLastName());
                    row.put("First IN", firstIn);
                    row.put("Last OUT", lastOut);
                    previewData.add(row);
                }
                break;

            case "Late Report":
                List<Attendance> lateAttendances = attendanceRepository.findAll().stream()
                        .filter(a -> !a.getPunchTime().toLocalDate().isBefore(fromDate) && !a.getPunchTime().toLocalDate().isAfter(toDate))
                        .filter(a -> empIds.contains(a.getEmployee().getId()))
                        .filter(a -> "IN".equals(a.getPunchType()))
                        .toList();

                for (Attendance a : lateAttendances) {
                    if (a.getPunchTime().toLocalTime().isAfter(java.time.LocalTime.of(8, 30))) {
                        long lateMins = java.time.Duration.between(java.time.LocalTime.of(8, 30), a.getPunchTime().toLocalTime()).toMinutes();
                        Map<String, String> row = new LinkedHashMap<>();
                        row.put("Date", a.getPunchTime().toLocalDate().toString());
                        row.put("Emp No", a.getEmployee().getEmpNo());
                        row.put("Name", a.getEmployee().getFirstName() + " " + a.getEmployee().getLastName());
                        row.put("Punch In", a.getPunchTime().toLocalTime().toString());
                        row.put("Late Minutes", String.valueOf(lateMins));
                        previewData.add(row);
                    }
                }
                break;

            case "OT Claimed vs Approved":
                List<OvertimeEntry> otEntries = overtimeEntryRepository.findAll().stream()
                        .filter(o -> !o.getOtDate().isBefore(fromDate) && !o.getOtDate().isAfter(toDate))
                        .filter(o -> empIds.contains(o.getEmployee().getId()))
                        .toList();

                for (OvertimeEntry o : otEntries) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Date", o.getOtDate().toString());
                    row.put("Emp No", o.getEmployee().getEmpNo());
                    row.put("Name", o.getEmployee().getFirstName() + " " + o.getEmployee().getLastName());
                    row.put("OT Hours", o.getHours() != null ? o.getHours().toString() : "0");
                    row.put("Status", o.getStatus());
                    row.put("Reason", o.getReason() != null ? o.getReason() : "-");
                    previewData.add(row);
                }
                break;

            // ==========================================
            // 🌴 LEAVE REPORTS
            // ==========================================
            case "Leave Balance Summary":
                int currentYear = fromDate.getYear();
                List<LeaveBalance> balances = leaveBalanceRepository.findAll().stream()
                        .filter(b -> b.getYear() == currentYear && empIds.contains(b.getEmployee().getId()))
                        .toList();

                for (LeaveBalance b : balances) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", b.getEmployee().getEmpNo());
                    row.put("Name", b.getEmployee().getFirstName() + " " + b.getEmployee().getLastName());
                    row.put("Leave Type", b.getLeaveType());
                    row.put("Total Days", String.valueOf(b.getTotalDays()));
                    row.put("Used Days", String.valueOf(b.getUsedDays()));
                    row.put("Balance", String.valueOf(b.getTotalDays() - b.getUsedDays()));
                    previewData.add(row);
                }
                break;

            case "Leave Taken Report":
                List<LeaveRequest> leaveRequests = leaveRequestRepository.findAll().stream()
                        .filter(l -> "APPROVED".equals(l.getStatus()))
                        .filter(l -> !l.getStartDate().isBefore(fromDate) && !l.getEndDate().isAfter(toDate))
                        .filter(l -> empIds.contains(l.getEmployee().getId()))
                        .toList();

                for (LeaveRequest l : leaveRequests) {
                    long days = ChronoUnit.DAYS.between(l.getStartDate(), l.getEndDate()) + 1;
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", l.getEmployee().getEmpNo());
                    row.put("Name", l.getEmployee().getFirstName() + " " + l.getEmployee().getLastName());
                    row.put("Leave Type", l.getLeaveType());
                    row.put("Start Date", l.getStartDate().toString());
                    row.put("End Date", l.getEndDate().toString());
                    row.put("Days", String.valueOf(days));
                    previewData.add(row);
                }
                break;

            case "No Pay Report":
                List<LeaveRequest> noPayRequests = leaveRequestRepository.findAll().stream()
                        .filter(l -> "APPROVED".equals(l.getStatus()) && "NO_PAY".equals(l.getLeaveType()))
                        .filter(l -> !l.getStartDate().isBefore(fromDate) && !l.getEndDate().isAfter(toDate))
                        .filter(l -> empIds.contains(l.getEmployee().getId()))
                        .toList();

                for (LeaveRequest l : noPayRequests) {
                    long days = ChronoUnit.DAYS.between(l.getStartDate(), l.getEndDate()) + 1;
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", l.getEmployee().getEmpNo());
                    row.put("Name", l.getEmployee().getFirstName() + " " + l.getEmployee().getLastName());
                    row.put("Start Date", l.getStartDate().toString());
                    row.put("End Date", l.getEndDate().toString());
                    row.put("Days", String.valueOf(days));
                    row.put("Reason", l.getReason() != null ? l.getReason() : "-");
                    previewData.add(row);
                }
                break;

            // ==========================================
            // 💰 PAYROLL REPORTS
            // ==========================================
            case "Monthly Payroll Summary":
                int year = fromDate.getYear();
                int month = fromDate.getMonthValue();

                List<Payslip> payslips = payslipRepository.findAll().stream()
                        .filter(p -> p.getPayrollRun() != null &&
                                p.getPayrollRun().getPeriodYear() == year &&
                                p.getPayrollRun().getPeriodMonth() == month)
                        .filter(p -> empIds.contains(p.getEmployee().getId()))
                        .toList();

                for (Payslip p : payslips) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", p.getEmployee().getEmpNo());
                    row.put("Name", p.getEmployee().getFirstName() + " " + p.getEmployee().getLastName());
                    row.put("Basic Salary", String.format("%.2f", p.getBasicSalary()));
                    BigDecimal allowances = p.getGrossSalary().subtract(p.getBasicSalary());
                    row.put("Allowances", String.format("%.2f", allowances));
                    row.put("Deductions", String.format("%.2f", p.getTotalDeductions()));
                    row.put("Net Pay", String.format("%.2f", p.getNetPay()));
                    previewData.add(row);
                }
                break;

            case "Bank Transfer Report":
                int bankYear = fromDate.getYear();
                int bankMonth = fromDate.getMonthValue();

                List<Payslip> bankPayslips = payslipRepository.findAll().stream()
                        .filter(p -> p.getPayrollRun() != null &&
                                p.getPayrollRun().getPeriodYear() == bankYear &&
                                p.getPayrollRun().getPeriodMonth() == bankMonth)
                        .filter(p -> empIds.contains(p.getEmployee().getId()))
                        .toList();

                for (Payslip p : bankPayslips) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", p.getEmployee().getEmpNo());
                    row.put("Name", p.getEmployee().getFirstName() + " " + p.getEmployee().getLastName());

                    String bankName = "-";
                    String accountNo = "-";
                    if (p.getEmployee().getBankDetails() != null && !p.getEmployee().getBankDetails().isEmpty()) {
                        EmployeeBankDetail bank = p.getEmployee().getBankDetails().get(0);
                        bankName = bank.getBankName() != null ? bank.getBankName() : "-";
                        accountNo = bank.getAccountNumber() != null ? bank.getAccountNumber() : "-";
                    }
                    row.put("Bank", bankName);
                    row.put("Account No", accountNo);
                    row.put("Net Pay", String.format("%.2f", p.getNetPay()));
                    previewData.add(row);
                }
                break;

            // ==========================================
            // 💻 ASSET REPORTS
            // ==========================================
            case "Employee Asset Allocation":
                List<AssetAssignment> assignments = assetAssignmentRepository.findAll().stream()
                        .filter(a -> "ACTIVE".equals(a.getStatus()))
                        .filter(a -> empIds.contains(a.getEmployee().getId()))
                        .toList();

                for (AssetAssignment aa : assignments) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Emp No", aa.getEmployee().getEmpNo());
                    row.put("Name", aa.getEmployee().getFirstName() + " " + aa.getEmployee().getLastName());
                    row.put("Asset Category", aa.getAsset().getCategory().getName());
                    row.put("Asset Name", aa.getAsset().getAssetName());
                    row.put("Serial No", aa.getAsset().getSerialNumber() != null ? aa.getAsset().getSerialNumber() : "-");
                    row.put("Qty", String.valueOf(aa.getQuantityTaken()));
                    row.put("Assigned Date", aa.getAssignedDate().toString());
                    previewData.add(row);
                }
                break;

            case "Asset Inventory":
                List<Asset> allAssets = assetRepository.findAll();
                for (Asset a : allAssets) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Asset Name", a.getAssetName());
                    row.put("Category", a.getCategory() != null ? a.getCategory().getName() : "-");
                    row.put("Serial No", a.getSerialNumber() != null ? a.getSerialNumber() : "-");
                    row.put("Status", a.getStatus() != null ? a.getStatus() : "-");
                    row.put("Total Qty", a.getTotalQuantity() != null ? a.getTotalQuantity().toString() : "0");
                    row.put("Available Qty", a.getAvailableQuantity() != null ? a.getAvailableQuantity().toString() : "0");
                    row.put("Purchase Date", a.getPurchaseDate() != null ? a.getPurchaseDate().toString() : "-");
                    previewData.add(row);
                }
                break;

            // ==========================================
            // 📋 AUDIT REPORTS
            // ==========================================
            case "System Audit Logs":
                LocalDateTime startDt = fromDate.atStartOfDay();
                LocalDateTime endDt = toDate.atTime(23, 59, 59);

                List<AuditLog> auditLogs = auditLogRepository.findAll().stream()
                        .filter(a -> a.getLoggedAt() != null && !a.getLoggedAt().isBefore(startDt) && !a.getLoggedAt().isAfter(endDt))
                        .toList();

                for (AuditLog a : auditLogs) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Date/Time", a.getLoggedAt() != null ? a.getLoggedAt().toString() : "-");
                    row.put("User", a.getUsername() != null ? a.getUsername() : "-");
                    row.put("Action", a.getAction() != null ? a.getAction() : "-");
                    row.put("Module", a.getModule() != null ? a.getModule() : "-");
                    row.put("Status", a.getActionStatus() != null ? a.getActionStatus() : "-");
                    previewData.add(row);
                }
                break;

            case "Login History":
                LocalDateTime logStart = fromDate.atStartOfDay();
                LocalDateTime logEnd = toDate.atTime(23, 59, 59);

                List<AuditLog> loginLogs = auditLogRepository.findAll().stream()
                        .filter(a -> a.getLoggedAt() != null && !a.getLoggedAt().isBefore(logStart) && !a.getLoggedAt().isAfter(logEnd))
                        .filter(a -> a.getAction() != null && a.getAction().toUpperCase().contains("LOGIN"))
                        .toList();

                for (AuditLog a : loginLogs) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Date/Time", a.getLoggedAt().toString());
                    row.put("User", a.getUsername() != null ? a.getUsername() : "-");
                    row.put("Action", a.getAction());
                    row.put("IP Address", a.getIpAddress() != null ? a.getIpAddress() : "-");
                    previewData.add(row);
                }
                break;

            // ==========================================
            // 🚗 FUEL/FLEET REPORT
            // ==========================================
            case "Fuel Allowance Report":
                try {
                    List<FleetReportDto> fleetData = fleetReportService.generateReport(fromDate, toDate, req.companyId());
                    for (FleetReportDto f : fleetData) {
                        Map<String, String> row = new LinkedHashMap<>();
                        row.put("Emp No", f.empNo());
                        row.put("Employee Name", f.employeeName());
                        row.put("Vehicle No", f.vehicleNo());
                        row.put("Fuel Type", f.fuelType());
                        row.put("Official KM", f.officialKm() != null ? f.officialKm().toString() : "0");
                        row.put("Personal KM", f.personalKm() != null ? f.personalKm().toString() : "0");
                        row.put("Fuel Quota", f.fuelQuota() != null ? f.fuelQuota().toString() : "0");
                        row.put("Used Liters", f.usedLiters() != null ? f.usedLiters().toString() : "0");
                        row.put("Remaining Liters", f.remainingLiters() != null ? f.remainingLiters().toString() : "0");
                        row.put("Allowance (LKR)", f.allowanceLkr() != null ? f.allowanceLkr().toString() : "0");
                        previewData.add(row);
                    }
                } catch (Exception e) {
                    System.err.println("Fuel report error: " + e.getMessage());
                    e.printStackTrace();
                }
                break;

            // ==========================================
            // 🚙 TRIP DETAILS REPORT
            // ==========================================
            case "Trip Details":
                LocalDateTime tripStart = fromDate.atStartOfDay();
                LocalDateTime tripEnd = toDate.atTime(23, 59, 59);

                List<VehicleTrip> trips = vehicleTripRepository.findByStartTimeBetween(tripStart, tripEnd);

                if (req.employeeIds() != null && !req.employeeIds().isEmpty()) {
                    trips = trips.stream()
                            .filter(t -> req.employeeIds().contains(t.getEmployee().getId()))
                            .toList();
                }

                for (VehicleTrip trip : trips) {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("Date", trip.getStartTime().toLocalDate().toString());
                    row.put("Emp No", trip.getEmployee().getEmpNo());
                    row.put("Employee Name", trip.getEmployee().getFirstName() + " " + trip.getEmployee().getLastName());
                    row.put("Vehicle No", trip.getVehicleNo() != null ? trip.getVehicleNo() : "-");
                    row.put("Reason", trip.getReason() != null ? trip.getReason() : "-");
                    row.put("Distance (KM)", trip.getDistanceKm() != null ? trip.getDistanceKm().toString() : "0");
                    row.put("Trip Type", trip.getTripType() != null ? trip.getTripType() : "-");
                    row.put("Status", trip.getStatus() != null ? trip.getStatus() : "-");
                    row.put("Approval Status", trip.getApprovalStatus() != null ? trip.getApprovalStatus() : "-");

                    // 🆕 Approve කරපු කෙනාගේ නම හෝ Admin
                    if (trip.getApprovedBy() != null) {
                        row.put("Approved By", trip.getApprovedBy().getFirstName() + " " + trip.getApprovedBy().getLastName());
                    } else if (trip.getApprovedAt() != null) {
                        row.put("Approved By", "Admin");
                    } else {
                        row.put("Approved By", "-");
                    }

                    row.put("Start Time", trip.getStartTime().toLocalTime().toString());
                    row.put("End Time", trip.getEndTime() != null ? trip.getEndTime().toLocalTime().toString() : "-");

                    // 🆕 Map එකට අවශ්‍ය දත්ත (Start Lat/Lng සහ End Lat/Lng වෙන වෙනම)
                    row.put("Start Lat", trip.getStartLat() != null ? String.valueOf(trip.getStartLat()) : "");
                    row.put("Start Lng", trip.getStartLng() != null ? String.valueOf(trip.getStartLng()) : "");
                    row.put("End Lat", trip.getEndLat() != null ? String.valueOf(trip.getEndLat()) : "");
                    row.put("End Lng", trip.getEndLng() != null ? String.valueOf(trip.getEndLng()) : "");

                    previewData.add(row);
                }
                break;

            default:
                System.out.println("⚠️ Report type not implemented: " + req.reportType());
                break;
        }

        return previewData;
    }

    // =========================================================================
    // 🎯 3. MAIN FILTER LOGIC
    // =========================================================================
    private List<Employee> filterEmployees(ReportRequest req) {
        return employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive())
                .filter(e -> req.companyId() == null || (e.getCompany() != null && e.getCompany().getId().equals(req.companyId())))
                .filter(e -> req.branchId() == null || (e.getBranch() != null && e.getBranch().getId().equals(req.branchId())))
                .filter(e -> req.departmentId() == null || (e.getDepartment() != null && e.getDepartment().getId().equals(req.departmentId())))
                .filter(e -> req.employeeIds() == null || req.employeeIds().isEmpty() || req.employeeIds().contains(e.getId()))
                .collect(Collectors.toList());
    }
}