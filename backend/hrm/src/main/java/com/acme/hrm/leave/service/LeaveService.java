package com.acme.hrm.leave.service;

import com.acme.hrm.attendance.domain.Holiday;
import com.acme.hrm.attendance.repository.HolidayRepository;
import com.acme.hrm.common.service.EmailService;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.domain.EmployeeReportingPerson;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.leave.domain.CompanyLeaveSettings;
import com.acme.hrm.leave.domain.LeaveBalance;
import com.acme.hrm.leave.domain.LeaveRequest;
import com.acme.hrm.leave.dto.ApproveRejectDto;
import com.acme.hrm.leave.dto.LeaveBalanceResponse;
import com.acme.hrm.leave.dto.LeaveRequestDto;
import com.acme.hrm.leave.dto.LeaveResponse;
import com.acme.hrm.leave.repository.LeaveBalanceRepository;
import com.acme.hrm.leave.repository.LeaveRequestRepository;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.ChronoField;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LeaveService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final LeaveBalanceRepository leaveBalanceRepository;
    private final EmployeeRepository employeeRepository;
    private final HolidayRepository holidayRepository;
    private final LeaveSettingsService leaveSettingsService;
    private final EmailService emailService;
    private final CompanyService companyService;

    // 🆕 අලුත් ලීව් බැලන්ස් සර්විස් එක inject කළා
    private final LeaveBalanceService leaveBalanceService;

    @Transactional
    public LeaveResponse applyLeave(LeaveRequestDto request) {
        Employee employee = employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        if (request.startDate().isBefore(LocalDate.now())) {
            throw new RuntimeException("Cannot apply for leave in the past.");
        }
        if (request.endDate().isBefore(request.startDate())) {
            throw new RuntimeException("End date cannot be before start date.");
        }

        CompanyLeaveSettings settings = leaveSettingsService.getOrDefault(employee.getCompany().getId());
        List<Holiday> holidays = holidayRepository.findByHolidayDateBetween(request.startDate(), request.endDate());

        double workingDaysRequested;
        if (request.startTime() != null && request.endTime() != null) {
            long minutes = Duration.between(request.startTime(), request.endTime()).toMinutes();
            workingDaysRequested = minutes / 480.0;
        } else {
            workingDaysRequested = calculateWorkingDays(request.startDate(), request.endDate(), settings, holidays);
        }

        if (workingDaysRequested <= 0) {
            throw new RuntimeException("The selected date/time range is invalid or contains only holidays.");
        }

        if (!"NO_PAY".equalsIgnoreCase(request.leaveType())) {
            int year = request.startDate().getYear();

            // 🆕 ලීව් ඉල්ලද්දී අලුත්ම බැලන්ස් එක තියෙනවද කියලා චෙක් කරලා හදාගන්නවා
            leaveBalanceService.ensureBalancesGenerated(employee, year);

            LeaveBalance balance = leaveBalanceRepository
                    .findByEmployeeIdAndLeaveTypeAndYear(employee.getId(), request.leaveType().toUpperCase(), year)
                    .orElseThrow(() -> new RuntimeException("Leave balance not found for " + request.leaveType()));

            double remaining = balance.getTotalDays() - balance.getUsedDays();
            if (workingDaysRequested > remaining) {
                throw new RuntimeException("Insufficient leave balance. You have " + remaining + " days remaining.");
            }
        }

        Employee currentApprover = employee.getReportingPersons().stream()
                .filter(erp -> erp.getApprovalLevel() == 1)
                .map(EmployeeReportingPerson::getReportingPerson)
                .findFirst().orElse(null);

        Employee coverPerson = null;
        if (request.coveringPersonId() != null) {
            coverPerson = employeeRepository.findById(request.coveringPersonId())
                    .orElseThrow(() -> new RuntimeException("Covering person not found"));
        }

        String status = (currentApprover == null && coverPerson == null) ? "APPROVED" : "PENDING";

        LeaveRequest leave = LeaveRequest.builder()
                .employee(employee)
                .leaveType(request.leaveType().toUpperCase())
                .startDate(request.startDate())
                .endDate(request.endDate())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .reason(request.reason())
                .documentUrl(request.documentUrl())
                .status(status)
                .coverStatus(coverPerson != null ? "PENDING" : "N/A")
                .coveringPerson(coverPerson)
                .currentApprover(currentApprover)
                .build();

        if (coverPerson != null && coverPerson.getEmail() != null) {
            emailService.sendEmail(
                    coverPerson.getEmail(),
                    "Leave Cover Request from " + employee.getFirstName(),
                    "Dear " + coverPerson.getFirstName() + ",\n\n" +
                            employee.getFirstName() + " has requested leave from " + request.startDate() + " to " + request.endDate() + ".\n" +
                            "Please log in to the HRM system to approve or reject this cover request.\n\nThank you."
            );
        }

        if (currentApprover != null && currentApprover.getEmail() != null) {
            emailService.sendEmail(
                    currentApprover.getEmail(),
                    "New Leave Request from " + employee.getFirstName(),
                    "Dear " + currentApprover.getFirstName() + ",\n\n" +
                            employee.getFirstName() + " " + employee.getLastName() + " has requested " + request.leaveType() + " leave.\n" +
                            "From: " + request.startDate() + "\n" +
                            "To: " + request.endDate() + "\n\n" +
                            "Please log in to the HRM system to approve or reject this request."
            );
        }

        return mapToResponse(leaveRequestRepository.save(leave));
    }

    @Transactional
    public LeaveResponse approveCover(Long leaveId, ApproveRejectDto request) {
        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new RuntimeException("Leave request not found"));

        leave.setCoverStatus(request.status().toUpperCase());

        if ("REJECTED".equalsIgnoreCase(request.status())) {
            leave.setStatus("REJECTED");
            leave.setAdminComment("Covering person rejected the request.");
            if (leave.getEmployee().getEmail() != null) {
                emailService.sendEmail(
                        leave.getEmployee().getEmail(),
                        "Leave Request Rejected - Cover Person",
                        "Dear " + leave.getEmployee().getFirstName() + ",\n\n" +
                                "Your leave request was rejected because your covering person declined.\n\n" +
                                "Thank you."
                );
            }
        } else if ("APPROVED".equalsIgnoreCase(request.status())) {
            if (leave.getCurrentApprover() != null && leave.getCurrentApprover().getEmail() != null) {
                emailService.sendEmail(
                        leave.getCurrentApprover().getEmail(),
                        "Leave Request Ready for Approval",
                        "Dear " + leave.getCurrentApprover().getFirstName() + ",\n\n" +
                                "The covering person has approved the leave request of " + leave.getEmployee().getFirstName() + ".\n" +
                                "Please log in to the HRM system to review and approve it.\n\nThank you."
                );
            }
        }

        return mapToResponse(leaveRequestRepository.save(leave));
    }

    @Transactional
    public LeaveResponse approveByReportingPerson(Long leaveId, ApproveRejectDto request) {
        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new RuntimeException("Leave request not found"));

        if ("REJECTED".equalsIgnoreCase(request.status())) {
            leave.setStatus("REJECTED");
            leave.setAdminComment(request.adminComment());
            if (leave.getEmployee().getEmail() != null) {
                emailService.sendEmail(
                        leave.getEmployee().getEmail(),
                        "Your Leave Request has been Rejected",
                        "Dear " + leave.getEmployee().getFirstName() + ",\n\n" +
                                "Your " + leave.getLeaveType() + " leave request has been REJECTED.\n" +
                                "Reason: " + (request.adminComment() != null ? request.adminComment() : "Not specified") + "\n\n" +
                                "Thank you."
                );
            }
        } else if ("APPROVED".equalsIgnoreCase(request.status())) {
            Employee currentApprover = leave.getCurrentApprover();

            int currentLevel = leave.getEmployee().getReportingPersons().stream()
                    .filter(erp -> erp.getReportingPerson().getId().equals(currentApprover.getId()))
                    .map(EmployeeReportingPerson::getApprovalLevel)
                    .findFirst().orElse(0);

            Employee nextApprover = leave.getEmployee().getReportingPersons().stream()
                    .filter(erp -> erp.getApprovalLevel() == currentLevel + 1)
                    .map(EmployeeReportingPerson::getReportingPerson)
                    .findFirst().orElse(null);

            if (nextApprover != null) {
                leave.setCurrentApprover(nextApprover);
                leave.setStatus("PENDING");
                if (nextApprover.getEmail() != null) {
                    emailService.sendEmail(
                            nextApprover.getEmail(),
                            "Leave Request Pending Your Approval",
                            "Dear " + nextApprover.getFirstName() + ",\n\n" +
                                    leave.getEmployee().getFirstName() + " " + leave.getEmployee().getLastName() + " has requested " + leave.getLeaveType() + " leave.\n" +
                                    "From: " + leave.getStartDate() + "\n" +
                                    "To: " + leave.getEndDate() + "\n\n" +
                                    "Please log in to the HRM system to approve or reject this request."
                    );
                }
            } else {
                leave.setStatus("APPROVED");
                leave.setCurrentApprover(null);

                double days = calculateDuration(leave);

                int year = leave.getStartDate().getYear();

                // 🆕 අවසන් අනුමැතිය දෙද්දීත් බැලන්ස් එක හරිද කියලා චෙක් කරනවා
                leaveBalanceService.ensureBalancesGenerated(leave.getEmployee(), year);

                LeaveBalance balance = leaveBalanceRepository
                        .findByEmployeeIdAndLeaveTypeAndYear(leave.getEmployee().getId(), leave.getLeaveType(), year)
                        .orElse(null);
                if (balance != null) {
                    balance.setUsedDays(balance.getUsedDays() + days);
                    leaveBalanceRepository.save(balance);
                }

                if (leave.getEmployee().getEmail() != null) {
                    emailService.sendEmail(
                            leave.getEmployee().getEmail(),
                            "Your Leave Request has been Approved",
                            "Dear " + leave.getEmployee().getFirstName() + ",\n\n" +
                                    "Your " + leave.getLeaveType() + " leave request has been APPROVED.\n" +
                                    "From: " + leave.getStartDate() + "\n" +
                                    "To: " + leave.getEndDate() + "\n\n" +
                                    "Thank you."
                    );
                }
            }
        }

        return mapToResponse(leaveRequestRepository.save(leave));
    }

    @Transactional
    public LeaveResponse approveFinal(Long leaveId, ApproveRejectDto request) {
        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new RuntimeException("Leave request not found"));

        leave.setStatus(request.status().toUpperCase());
        leave.setAdminComment(request.adminComment());

        if ("APPROVED".equalsIgnoreCase(request.status())) {
            double days = calculateDuration(leave);

            int year = leave.getStartDate().getYear();

            // 🆕 අවසන් අනුමැතිය දෙද්දීත් බැලන්ස් එක හරිද කියලා චෙක් කරනවා
            leaveBalanceService.ensureBalancesGenerated(leave.getEmployee(), year);

            LeaveBalance balance = leaveBalanceRepository
                    .findByEmployeeIdAndLeaveTypeAndYear(leave.getEmployee().getId(), leave.getLeaveType(), year)
                    .orElse(null);
            if (balance != null) {
                balance.setUsedDays(balance.getUsedDays() + days);
                leaveBalanceRepository.save(balance);
            }
            if (leave.getEmployee().getEmail() != null) {
                emailService.sendEmail(
                        leave.getEmployee().getEmail(),
                        "Your Leave Request has been Approved",
                        "Dear " + leave.getEmployee().getFirstName() + ",\n\n" +
                                "Your " + leave.getLeaveType() + " leave request has been APPROVED.\n" +
                                "From: " + leave.getStartDate() + "\nTo: " + leave.getEndDate() + "\n\nThank you."
                );
            }
        } else if ("REJECTED".equalsIgnoreCase(request.status())) {
            if (leave.getEmployee().getEmail() != null) {
                emailService.sendEmail(
                        leave.getEmployee().getEmail(),
                        "Your Leave Request has been Rejected",
                        "Dear " + leave.getEmployee().getFirstName() + ",\n\n" +
                                "Your " + leave.getLeaveType() + " leave request has been REJECTED.\n" +
                                "Reason: " + (request.adminComment() != null ? request.adminComment() : "Not specified") + "\n\n" +
                                "Thank you."
                );
            }
        }

        return mapToResponse(leaveRequestRepository.save(leave));
    }

    @Transactional
    public LeaveResponse adminCancelLeave(Long id) {
        LeaveRequest leave = leaveRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Leave request not found"));

        if ("CANCELLED".equals(leave.getStatus()) || "REJECTED".equals(leave.getStatus())) {
            throw new RuntimeException("Cannot cancel this leave.");
        }

        if ("APPROVED".equals(leave.getStatus())) {
            double days = calculateDuration(leave);

            int year = leave.getStartDate().getYear();

            // 🆕 කැන්සල් කරද්දී බැලන්ස් එක තියෙනවද බලනවා
            leaveBalanceService.ensureBalancesGenerated(leave.getEmployee(), year);

            LeaveBalance balance = leaveBalanceRepository
                    .findByEmployeeIdAndLeaveTypeAndYear(leave.getEmployee().getId(), leave.getLeaveType(), year)
                    .orElse(null);
            if (balance != null) {
                balance.setUsedDays(Math.max(0.0, balance.getUsedDays() - days));
                leaveBalanceRepository.save(balance);
            }
        }

        leave.setStatus("CANCELLED");
        return mapToResponse(leaveRequestRepository.save(leave));
    }

    @Transactional
    public LeaveResponse cancelLeave(Long id) {
        LeaveRequest leave = leaveRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Leave request not found"));

        if (!"PENDING".equals(leave.getStatus())) {
            throw new RuntimeException("Only pending leave requests can be cancelled.");
        }

        leave.setStatus("CANCELLED");

        if (leave.getCurrentApprover() != null && leave.getCurrentApprover().getEmail() != null) {
            emailService.sendEmail(
                    leave.getCurrentApprover().getEmail(),
                    "Leave Request Cancelled",
                    "Dear " + leave.getCurrentApprover().getFirstName() + ",\n\n" +
                            leave.getEmployee().getFirstName() + " " + leave.getEmployee().getLastName() + " has cancelled their leave request.\n\n" +
                            "You do not need to take any action."
            );
        }

        return mapToResponse(leaveRequestRepository.save(leave));
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> getMyLeaves(Long employeeId) {
        return leaveRequestRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId)
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> getAllLeavesForAdmin() {
        List<LeaveRequest> leaves;

        if (SecurityUtils.isSuperAdmin()) {
            leaves = leaveRequestRepository.findAll();
        } else {
            List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
            Set<Long> allowedCompanyIds = allowedCompanies.stream()
                    .map(CompanyResponse::id)
                    .collect(Collectors.toSet());

            leaves = leaveRequestRepository.findAll().stream()
                    .filter(l -> l.getEmployee() != null && l.getEmployee().getCompany() != null)
                    .filter(l -> allowedCompanyIds.contains(l.getEmployee().getCompany().getId()))
                    .toList();
        }

        return leaves.stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> getPendingCovers(Long employeeId) {
        return leaveRequestRepository.findAll().stream()
                .filter(l -> l.getCoveringPerson() != null && l.getCoveringPerson().getId().equals(employeeId) && "PENDING".equals(l.getCoverStatus()))
                .map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> getMyApprovalRequests(Long employeeId) {
        return leaveRequestRepository.findAll().stream()
                .filter(l -> l.getCurrentApprover() != null
                        && l.getCurrentApprover().getId().equals(employeeId)
                        && "PENDING".equals(l.getStatus())
                        && !"PENDING".equals(l.getCoverStatus()))
                .map(this::mapToResponse).toList();
    }

    // 🆕 readOnly = true අයින් කළා (මොකද මේක ඇතුලේ බැලන්ස් අලුතෙන් හැදෙන්න පුළුවන් නිසා)
    @Transactional
    public List<LeaveBalanceResponse> getBalances(Long employeeId, Integer year) {
        int targetYear = (year != null) ? year : LocalDate.now().getYear();

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        // 🆕 බැලන්ස් බලද්දී අලුත්ම අගයන් (මාස ගතවෙලා නම්) එන්න හදනවා
        leaveBalanceService.ensureBalancesGenerated(employee, targetYear);

        return leaveBalanceRepository.findByEmployeeIdAndYear(employeeId, targetYear).stream()
                .map(b -> new LeaveBalanceResponse(
                        b.getLeaveType(), b.getTotalDays(), b.getUsedDays(), b.getTotalDays() - b.getUsedDays()
                )).toList();
    }

    private double calculateWorkingDays(LocalDate start, LocalDate end, CompanyLeaveSettings settings, List<Holiday> holidays) {
        double workingDays = 0;
        LocalDate date = start;
        while (!date.isAfter(end)) {
            final LocalDate currentDate = date;
            boolean isHoliday = holidays.stream().anyMatch(h -> h.getHolidayDate().equals(currentDate));

            if (!isHoliday) {
                DayOfWeek dow = currentDate.getDayOfWeek();
                if (dow == DayOfWeek.SUNDAY) {
                    if (settings.isSundayWorking()) workingDays += 1.0;
                } else if (dow == DayOfWeek.SATURDAY) {
                    int weekOfMonth = currentDate.get(ChronoField.ALIGNED_WEEK_OF_MONTH);
                    if (weekOfMonth <= 2) {
                        if (!settings.isSaturdayFirstTwoOff()) workingDays += 1.0;
                    } else {
                        if (settings.isSaturdayLastHalfDay()) workingDays += 0.5;
                        else workingDays += 1.0;
                    }
                } else {
                    workingDays += 1.0;
                }
            }
            date = date.plusDays(1);
        }
        return Math.max(0.0, workingDays);
    }

    private double calculateDuration(LeaveRequest leave) {
        if (leave.getStartTime() != null && leave.getEndTime() != null) {
            long minutes = Duration.between(leave.getStartTime(), leave.getEndTime()).toMinutes();
            return minutes / 480.0;
        }

        CompanyLeaveSettings settings = leaveSettingsService.getOrDefault(leave.getEmployee().getCompany().getId());
        List<Holiday> holidays = holidayRepository.findByHolidayDateBetween(leave.getStartDate(), leave.getEndDate());
        return calculateWorkingDays(leave.getStartDate(), leave.getEndDate(), settings, holidays);
    }

    private LeaveResponse mapToResponse(LeaveRequest l) {
        return new LeaveResponse(
                l.getId(),
                l.getEmployee().getFirstName() + " " + l.getEmployee().getLastName(),
                l.getEmployee().getEmpNo(),
                l.getLeaveType(),
                l.getStartDate(),
                l.getEndDate(),
                l.getReason(),
                l.getDocumentUrl(),
                l.getStatus(),
                l.getCoverStatus(),
                l.getCoveringPerson() != null ? l.getCoveringPerson().getFirstName() + " " + l.getCoveringPerson().getLastName() : null,
                l.getCurrentApprover() != null ? l.getCurrentApprover().getFirstName() + " " + l.getCurrentApprover().getLastName() : null,
                l.getAdminComment(),
                l.getCreatedAt()
        );
    }
}