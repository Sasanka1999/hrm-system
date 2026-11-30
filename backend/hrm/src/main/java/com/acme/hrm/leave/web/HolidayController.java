package com.acme.hrm.leave.web;

import com.acme.hrm.attendance.domain.Holiday;
import com.acme.hrm.leave.dto.HolidayRequest;
import com.acme.hrm.leave.service.HolidayService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/holidays")
@RequiredArgsConstructor
public class HolidayController {

    private final HolidayService holidayService;

    @GetMapping
    public List<Holiday> getAll() {
        return holidayService.getAll();
    }

    @PostMapping
    public Holiday create(@RequestBody HolidayRequest request) {
        return holidayService.create(request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        holidayService.delete(id);
    }
}