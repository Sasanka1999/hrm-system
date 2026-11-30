package com.acme.hrm.attendance.web;

import com.acme.hrm.attendance.dto.AdminAttendanceResponse;
import com.acme.hrm.attendance.dto.DailyAttendanceResponse;
import com.acme.hrm.attendance.dto.PunchRequest;
import com.acme.hrm.attendance.dto.PunchResponse;
import com.acme.hrm.attendance.service.AttendanceService;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    @PostMapping("/punch")
    @PreAuthorize("isAuthenticated()")
    public PunchResponse punch(@RequestBody PunchRequest request) {
        return attendanceService.punch(request);
    }

    @GetMapping("/employee/{id}/daily")
    @PreAuthorize("isAuthenticated()")
    public List<DailyAttendanceResponse> getDailyHistory(
            @PathVariable Long id, @RequestParam int year, @RequestParam int month) {
        return attendanceService.getDailyHistory(id, year, month);
    }

    // 🆕 Admin Report (Frontend එකෙන් /admin කියලා එව්වත් වැඩ කරන්න දෙපාරක් දැම්මා)
    @GetMapping({"/admin", "/admin/report"})
    public List<AdminAttendanceResponse> getAdminReport(
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String epfNo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return attendanceService.getAdminAttendanceReport(companyId, branchId, departmentId, epfNo, startDate, endDate);
    }

    // Excel Export Endpoint
    @GetMapping("/admin/report/export")
    public ResponseEntity<byte[]> exportExcel(
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String epfNo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) throws IOException {

        List<AdminAttendanceResponse> data = attendanceService.getAdminAttendanceReport(companyId, branchId, departmentId, epfNo, startDate, endDate);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Attendance Report");

            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            Row headerRow = sheet.createRow(0);
            String[] columns = {
                    "EPF No", "Employee Name", "Company", "Department", "Branch",
                    "Date", "First IN", "Last OUT", "Total Hours", "Late (min)", "Status"
            };
            for (int i = 0; i < columns.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(columns[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 1;
            for (AdminAttendanceResponse r : data) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(r.epfNo() != null ? r.epfNo() : "-");
                row.createCell(1).setCellValue(r.employeeName() + " (" + r.empNo() + ")");
                row.createCell(2).setCellValue(r.companyName());
                row.createCell(3).setCellValue(r.departmentName());
                row.createCell(4).setCellValue(r.branchName());
                row.createCell(5).setCellValue(r.date().toString());
                row.createCell(6).setCellValue(r.firstIn() != null ? r.firstIn().toLocalTime().toString() : "-");
                row.createCell(7).setCellValue(r.lastOut() != null ? r.lastOut().toLocalTime().toString() : "-");
                row.createCell(8).setCellValue(r.totalHours());
                row.createCell(9).setCellValue(r.lateMinutes());
                row.createCell(10).setCellValue(r.status());
            }

            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);

            workbook.write(out);
            byte[] excelData = out.toByteArray();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
            headers.setContentDispositionFormData("attachment", "Attendance_Report.xlsx");

            return ResponseEntity.ok().headers(headers).body(excelData);
        }
    }

    // 🆕 Supervisor Report (Frontend එකෙන් /supervisor කියලා එව්වත් වැඩ කරන්න)
    @GetMapping({"/supervisor", "/supervisor/report"})
    public List<AdminAttendanceResponse> getSupervisorReport(
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String epfNo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return attendanceService.getSupervisorAttendanceReport(companyId, branchId, departmentId, epfNo, startDate, endDate);
    }
}