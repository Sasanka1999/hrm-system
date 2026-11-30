package com.acme.hrm.leave.service;

import com.acme.hrm.attendance.domain.Holiday;
import com.acme.hrm.attendance.repository.HolidayRepository;
import com.acme.hrm.leave.dto.HolidayRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class HolidayService {

    private final HolidayRepository holidayRepository;

    @Transactional(readOnly = true)
    public List<Holiday> getAll() {
        return holidayRepository.findAll().stream()
                .filter(h -> !h.isDeleted())
                .sorted((a, b) -> a.getHolidayDate().compareTo(b.getHolidayDate()))
                .toList();
    }

    @Transactional
    public Holiday create(HolidayRequest req) {
        if (holidayRepository.findByHolidayDate(req.holidayDate()).isPresent()) {
            throw new RuntimeException("Holiday already exists for date: " + req.holidayDate());
        }
        Holiday h = Holiday.builder()
                .holidayDate(req.holidayDate())
                .name(req.name())
                .holidayType(req.holidayType() != null ? req.holidayType() : "PUBLIC")
                .build();
        return holidayRepository.save(h);
    }

    @Transactional
    public void delete(Long id) {
        Holiday h = holidayRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Holiday not found"));
        h.setDeleted(true);
        holidayRepository.save(h);
    }
}