package com.acme.hrm.common.web;

import com.acme.hrm.common.persistence.AuditLog;
import com.acme.hrm.common.persistence.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/audit-logs")
@RequiredArgsConstructor
public class AuditLogController {

    private final AuditLogRepository auditLogRepository;

    @GetMapping
    public List<AuditLog> getAllLogs() {
        // අලුත්ම ඒවා මුලින් එන විදිහට Sort කරනවා
        return auditLogRepository.findAll(Sort.by(Sort.Direction.DESC, "loggedAt"));
    }
}