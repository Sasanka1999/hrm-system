package com.acme.hrm.calendar.web;

import com.acme.hrm.calendar.dto.CalendarEventRequest;
import com.acme.hrm.calendar.dto.CalendarEventResponse;
import com.acme.hrm.calendar.service.CalendarEventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/calendar")
@RequiredArgsConstructor
public class CalendarEventController {

    private final CalendarEventService calendarService;

    @GetMapping
    public List<CalendarEventResponse> getEvents(
            @RequestParam int year,
            @RequestParam int month) {
        return calendarService.getEventsForMonth(year, month);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CalendarEventResponse createEvent(@Valid @RequestBody CalendarEventRequest request) {
        return calendarService.createEvent(request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteEvent(@PathVariable Long id) {
        calendarService.deleteEvent(id);
    }

    @PutMapping("/{id}/toggle")
    public CalendarEventResponse toggleComplete(@PathVariable Long id) {
        return calendarService.toggleComplete(id);
    }
}