package com.acme.hrm.organization.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.domain.Shift;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.dto.ShiftRequest;
import com.acme.hrm.organization.dto.ShiftResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.repository.ShiftRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ShiftService {

    private final ShiftRepository shiftRepository;
    private final CompanyRepository companyRepository;
    private final CompanyService companyService;

    public EffectiveShift getEffectiveShift(Employee employee) {
        if (employee.getShift() != null && !employee.getShift().isDeleted() && employee.getShift().isActive()) {
            return new EffectiveShift(
                    employee.getShift().getStartTime(),
                    employee.getShift().getEndTime(),
                    employee.getShift().getBreakMinutes(),
                    employee.getShift().getGraceMinutes(),
                    employee.getShift().getHalfDayHours(),
                    employee.getShift().isNightShift()
            );
        }
        if (employee.getCompany() != null) {
            Shift defaultShift = shiftRepository
                    .findByCompanyIdAndCodeAndDeletedFalse(employee.getCompany().getId(), "SFT_DEFAULT") // 🆕 Fixed
                    .orElse(null);
            if (defaultShift != null && defaultShift.isActive()) {
                return new EffectiveShift(
                        defaultShift.getStartTime(),
                        defaultShift.getEndTime(),
                        defaultShift.getBreakMinutes(),
                        defaultShift.getGraceMinutes(),
                        defaultShift.getHalfDayHours(),
                        defaultShift.isNightShift()
                );
            }
        }
        return new EffectiveShift(
                LocalTime.of(8, 30),
                LocalTime.of(17, 30),
                60, 10, new BigDecimal("4.00"), false
        );
    }

    @Transactional(readOnly = true)
    public List<ShiftResponse> getAll() {
        if (SecurityUtils.isSuperAdmin()) {
            return shiftRepository.findAll().stream()
                    .filter(s -> !s.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }
        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());
        return shiftRepository.findAll().stream()
                .filter(s -> !s.isDeleted())
                .filter(s -> s.getCompany() != null && allowedCompanyIds.contains(s.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ShiftResponse> getByCompany(Long companyId) {
        return shiftRepository.findByCompanyIdAndDeletedFalseOrderByNameAsc(companyId) // 🆕 Fixed
                .stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public ShiftResponse getById(Long id) {
        Shift shift = shiftRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Shift not found"));
        return mapToResponse(shift);
    }

    @Transactional
    public ShiftResponse create(ShiftRequest req) {
        if (shiftRepository.existsByCompanyIdAndCodeAndDeletedFalse(req.companyId(), req.code())) { // 🆕 Fixed
            throw new RuntimeException("Shift code already exists for this company.");
        }
        Company company = companyRepository.findById(req.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Shift shift = Shift.builder()
                .company(company)
                .code(req.code().trim().toUpperCase())
                .name(req.name().trim())
                .startTime(req.startTime())
                .endTime(req.endTime())
                .breakMinutes(req.breakMinutes() != null ? req.breakMinutes() : 60)
                .graceMinutes(req.graceMinutes() != null ? req.graceMinutes() : 10)
                .halfDayHours(req.halfDayHours() != null ? req.halfDayHours() : new BigDecimal("4.00"))
                .isNightShift(req.isNightShift() != null ? req.isNightShift() : false)
                .active(req.active() != null ? req.active() : true)
                .build();

        return mapToResponse(shiftRepository.save(shift));
    }

    @Transactional
    public ShiftResponse update(Long id, ShiftRequest req) {
        Shift shift = shiftRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Shift not found"));

        if (!shift.getCode().equalsIgnoreCase(req.code())
                && shiftRepository.existsByCompanyIdAndCodeAndDeletedFalse(shift.getCompany().getId(), req.code())) {
            throw new RuntimeException("Shift code already exists for this company.");
        }

        shift.setCode(req.code().trim().toUpperCase());
        shift.setName(req.name().trim());
        shift.setStartTime(req.startTime());
        shift.setEndTime(req.endTime());
        if (req.breakMinutes() != null) shift.setBreakMinutes(req.breakMinutes());
        if (req.graceMinutes() != null) shift.setGraceMinutes(req.graceMinutes());
        if (req.halfDayHours() != null) shift.setHalfDayHours(req.halfDayHours());
        if (req.isNightShift() != null) shift.setNightShift(req.isNightShift());
        if (req.active() != null) shift.setActive(req.active());

        return mapToResponse(shiftRepository.save(shift));
    }

    @Transactional
    public void delete(Long id) {
        Shift shift = shiftRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Shift not found"));
        if ("SFT_DEFAULT".equals(shift.getCode())) {
            throw new RuntimeException("Cannot delete the default shift.");
        }
        shift.setDeleted(true);
        shiftRepository.save(shift);
    }

    private ShiftResponse mapToResponse(Shift s) {
        return new ShiftResponse(
                s.getId(),
                s.getCompany().getId(),
                s.getCompany().getName(),
                s.getCode(),
                s.getName(),
                s.getStartTime(),
                s.getEndTime(),
                s.getBreakMinutes(),
                s.getGraceMinutes(),
                s.getHalfDayHours(),
                s.isNightShift(),
                s.isActive()
        );
    }

    public record EffectiveShift(
            LocalTime startTime,
            LocalTime endTime,
            int breakMinutes,
            int graceMinutes,
            BigDecimal halfDayHours,
            boolean isNightShift
    ) {
        public LocalTime getEffectiveStart() { return startTime; }
        public LocalTime getEffectiveEnd() { return endTime; }
        public int getGraceMinutes() { return graceMinutes; }
        public int getBreakMinutes() { return breakMinutes; }
    }
}