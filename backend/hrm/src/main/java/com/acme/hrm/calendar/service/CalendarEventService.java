package com.acme.hrm.calendar.service;

import com.acme.hrm.calendar.domain.CalendarEvent;
import com.acme.hrm.calendar.dto.CalendarEventRequest;
import com.acme.hrm.calendar.dto.CalendarEventResponse;
import com.acme.hrm.calendar.repository.CalendarEventRepository;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.repository.CompanyRepository; // 🆕 Import
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CalendarEventService {

    private final CalendarEventRepository eventRepository;
    private final EmployeeRepository employeeRepository;
    private final CompanyRepository companyRepository; // 🆕 Inject කළා

    @Transactional(readOnly = true)
    public List<CalendarEventResponse> getEventsForMonth(int year, int month) {
        Long companyId = SecurityUtils.getCurrentUser().getCompanyId();
        Long employeeId = SecurityUtils.getCurrentUser().getEmployeeId();

        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDateTime start = yearMonth.atDay(1).atStartOfDay();
        LocalDateTime end = yearMonth.atEndOfMonth().atTime(23, 59, 59);

        return eventRepository.findEventsForMonth(companyId, employeeId, start, end)
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional
    public CalendarEventResponse createEvent(CalendarEventRequest request) {
        Long companyId = SecurityUtils.getCurrentUser().getCompanyId();
        Long currentEmpId = SecurityUtils.getCurrentUser().getEmployeeId();

        // 🆕 Company එක Database එකෙන් ගන්නවා (Builder Error එක අයින් කරන්න)
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Employee employee = null;
        if (request.employeeId() != null) {
            employee = employeeRepository.findById(request.employeeId())
                    .orElseThrow(() -> new RuntimeException("Employee not found"));
        }

        CalendarEvent event = CalendarEvent.builder()
                .company(company) // 🆕 දැන් අලුත් Company Object එක දානවා
                .employee(employee)
                .title(request.title())
                .description(request.description())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .eventType(request.eventType().toUpperCase())
                .isAllDay(request.isAllDay())
                .createdBy(currentEmpId)
                .build();

        return mapToResponse(eventRepository.save(event));
    }

    @Transactional
    public void deleteEvent(Long id) {
        CalendarEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        event.setDeleted(true);
        eventRepository.save(event);
    }

    @Transactional
    public CalendarEventResponse toggleComplete(Long id) {
        CalendarEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        event.setCompleted(!event.isCompleted());
        return mapToResponse(eventRepository.save(event));
    }

    private CalendarEventResponse mapToResponse(CalendarEvent event) {
        return new CalendarEventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStartTime(),
                event.getEndTime(),
                event.getEventType(),
                event.isAllDay(),
                event.isCompleted(),
                event.getEmployee() != null ? event.getEmployee().getId() : null,
                event.getEmployee() != null ? event.getEmployee().getFullName() : "Company Wide"
        );
    }
}