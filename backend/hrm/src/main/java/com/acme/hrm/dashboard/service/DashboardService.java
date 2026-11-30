package com.acme.hrm.dashboard.service;

import com.acme.hrm.attendance.repository.AttendanceRepository;
import com.acme.hrm.dashboard.dto.DashboardResponse;
import com.acme.hrm.dashboard.dto.DashboardResponse.Celebration;
import com.acme.hrm.dashboard.dto.DashboardResponse.ExpiringDoc;
import com.acme.hrm.dashboard.dto.DashboardResponse.PendingApproval;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeDocumentRepository;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.leave.domain.LeaveRequest;
import com.acme.hrm.leave.repository.LeaveRequestRepository;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.payroll.domain.OvertimeEntry;
import com.acme.hrm.payroll.repository.OvertimeEntryRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.MonthDay;
import java.time.Period;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DashboardService {

    private final EmployeeRepository employeeRepository;
    private final AttendanceRepository attendanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final OvertimeEntryRepository overtimeEntryRepository;
    private final EmployeeDocumentRepository documentRepository;

    private final CompanyService companyService;
    private final CompanyRepository companyRepository;

    @Transactional(readOnly = true)
    public DashboardResponse getDashboardData() {
        Long currentEmpId = SecurityUtils.getCurrentUser().getEmployeeId();
        Long currentCompanyId = SecurityUtils.getCurrentCompanyId();
        LocalDate today = LocalDate.now();

        // 🆕 0. Company Name සහ Logo එක හොයාගන්නවා
        String companyName = "System Administration";
        String companyLogoUrl = null; // 🆕 අලුත් Variable එක

        if (currentCompanyId != null) {
            Company company = companyRepository.findById(currentCompanyId).orElse(null);
            if (company != null) {
                companyName = company.getName();
                companyLogoUrl = company.getLogoUrl(); // 🆕 ලෝගෝ එක මෙතනදී අරගන්නවා
            } else {
                companyName = "No Company Assigned";
            }
        }

        // 1. ලොග් වෙච්ච කෙනාට අදාළ Companies ටික ගන්නවා
        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        // 2. ඒ Companies වල ඉන්න Employees විතරක් Filter කරනවා
        List<Employee> activeEmployees = employeeRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.isActive())
                .filter(e -> e.getCompany() != null && allowedCompanyIds.contains(e.getCompany().getId()))
                .toList();

        int totalEmployees = activeEmployees.size();

        // Present Today
        int presentToday = (int) attendanceRepository.findAll().stream()
                .filter(a -> a.getPunchTime() != null && a.getPunchTime().toLocalDate().equals(today)
                        && "IN".equalsIgnoreCase(a.getPunchType()) && a.getEmployee() != null)
                .filter(a -> allowedCompanyIds.contains(a.getEmployee().getCompany().getId()))
                .map(a -> a.getEmployee().getId())
                .distinct()
                .count();

        // On Leave Today
        int onLeaveToday = (int) leaveRequestRepository.findAll().stream()
                .filter(l -> "APPROVED".equals(l.getStatus()) && l.getEmployee() != null &&
                        l.getStartDate() != null && l.getEndDate() != null &&
                        !today.isBefore(l.getStartDate()) && !today.isAfter(l.getEndDate()))
                .filter(l -> allowedCompanyIds.contains(l.getEmployee().getCompany().getId()))
                .map(l -> l.getEmployee().getId())
                .distinct()
                .count();

        // 3. Birthdays & Anniversaries
        List<Celebration> birthdays = new ArrayList<>();
        List<Celebration> anniversaries = new ArrayList<>();

        for (Employee emp : activeEmployees) {
            if (emp.getDateOfBirth() != null) {
                MonthDay bday = MonthDay.from(emp.getDateOfBirth());
                if (isUpcoming(bday, today)) {
                    birthdays.add(new Celebration(emp.getId(), emp.getFirstName() + " " + emp.getLastName(), emp.getEmpNo(), emp.getDateOfBirth(), "BIRTHDAY", 0));
                }
            }
            if (emp.getDateOfJoining() != null) {
                MonthDay doj = MonthDay.from(emp.getDateOfJoining());
                if (isUpcoming(doj, today)) {
                    int years = Period.between(emp.getDateOfJoining(), today).getYears();
                    if (years > 0) {
                        anniversaries.add(new Celebration(emp.getId(), emp.getFirstName() + " " + emp.getLastName(), emp.getEmpNo(), emp.getDateOfJoining(), "ANNIVERSARY", years));
                    }
                }
            }
        }

        // 4. Pending Approvals
        List<PendingApproval> pendingApprovals = new ArrayList<>();
        if (currentEmpId != null) {
            List<LeaveRequest> leaves = leaveRequestRepository.findAll().stream()
                    .filter(l -> "PENDING".equals(l.getStatus()) && l.getCurrentApprover() != null && l.getCurrentApprover().getId().equals(currentEmpId) && l.getEmployee() != null)
                    .toList();

            for (LeaveRequest l : leaves) {
                try {
                    pendingApprovals.add(new PendingApproval(
                            l.getId(), "LEAVE",
                            l.getEmployee().getFirstName() + " " + l.getEmployee().getLastName(),
                            l.getEmployee().getEmpNo(),
                            (l.getLeaveType() != null ? l.getLeaveType() : "N/A") + " Leave (" + l.getStartDate() + " to " + l.getEndDate() + ")",
                            l.getCreatedAt() != null ? l.getCreatedAt().toLocalDate() : today
                    ));
                } catch (Exception e) { log.warn("Skip leave: " + l.getId()); }
            }

            List<OvertimeEntry> ots = overtimeEntryRepository.findAll().stream()
                    .filter(o -> "PENDING".equals(o.getStatus()) && o.getApprover() != null && o.getApprover().getId().equals(currentEmpId) && o.getEmployee() != null)
                    .toList();

            for (OvertimeEntry o : ots) {
                try {
                    pendingApprovals.add(new PendingApproval(
                            o.getId(), "OVERTIME",
                            o.getEmployee().getFirstName() + " " + o.getEmployee().getLastName(),
                            o.getEmployee().getEmpNo(),
                            (o.getHours() != null ? o.getHours() : 0) + " hrs OT - " + (o.getReason() != null ? o.getReason() : "No reason"),
                            o.getOtDate() != null ? o.getOtDate() : today
                    ));
                } catch (Exception e) { log.warn("Skip OT: " + o.getId()); }
            }
        }

        // 5. Expiring Documents
        LocalDate next30Days = today.plusDays(30);
        List<ExpiringDoc> expiringDocs = documentRepository.findAll().stream()
                .filter(d -> !d.isDeleted() && d.getExpiryDate() != null && d.getEmployee() != null)
                .filter(d -> allowedCompanyIds.contains(d.getEmployee().getCompany().getId()))
                .filter(d -> !d.getExpiryDate().isBefore(today) && !d.getExpiryDate().isAfter(next30Days))
                .map(d -> {
                    try {
                        long daysLeft = ChronoUnit.DAYS.between(today, d.getExpiryDate());
                        return new ExpiringDoc(d.getId(), d.getEmployee().getFirstName() + " " + d.getEmployee().getLastName(), d.getDocumentName() != null ? d.getDocumentName() : "Unknown", d.getDocumentType() != null ? d.getDocumentType() : "OTHER", d.getExpiryDate(), daysLeft);
                    } catch (Exception e) { return null; }
                })
                .filter(doc -> doc != null)
                .sorted(Comparator.comparingLong(ExpiringDoc::daysLeft))
                .collect(Collectors.toList());

        birthdays.sort(Comparator.comparing(c -> c.date().getMonthValue() * 100 + c.date().getDayOfMonth()));
        anniversaries.sort(Comparator.comparing(c -> c.date().getMonthValue() * 100 + c.date().getDayOfMonth()));

        return new DashboardResponse(
                companyName,
                companyLogoUrl, // 🆕 හදපු ලෝගෝ එක මෙතනින් යවනවා
                totalEmployees, presentToday, onLeaveToday, pendingApprovals.size(),
                birthdays, anniversaries, pendingApprovals, expiringDocs
        );
    }

    private boolean isUpcoming(MonthDay eventDay, LocalDate today) {
        for (int i = 0; i <= 7; i++) {
            LocalDate futureDate = today.plusDays(i);
            if (MonthDay.from(futureDate).equals(eventDay)) return true;
        }
        return false;
    }
}