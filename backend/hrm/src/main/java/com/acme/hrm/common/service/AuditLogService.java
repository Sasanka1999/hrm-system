package com.acme.hrm.common.service;

import com.acme.hrm.common.persistence.AuditLog;
import com.acme.hrm.common.persistence.AuditLogRepository;
import com.acme.hrm.security.service.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    // 🆕 REQUIRES_NEW දැම්ම නිසා මේක වෙනම Transaction එකක් විදිහට Run වෙනවා
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String action, String module, Long recordId, String oldValues, String newValues) {
        try {
            String username = "SYSTEM";
            Long userId = null;

            // Security Context එකේ අවුලක් තිබ්බොත් ඒක මෙතනින් අල්ලගන්නවා
            try {
                if (SecurityUtils.getCurrentUser() != null) {
                    username = SecurityUtils.getCurrentUser().getUsername();
                    userId = SecurityUtils.getCurrentUser().getId();
                }
            } catch (Exception e) {
                // Ignore Security errors
            }

            AuditLog log = AuditLog.builder()
                    .userId(userId)
                    .username(username)
                    .action(action)
                    .module(module)
                    .recordId(recordId)
                    .oldValues(oldValues)
                    .newValues(newValues)
                    .ipAddress("127.0.0.1")
                    .actionStatus("SUCCESS")
                    .loggedAt(LocalDateTime.now())
                    .build();

            auditLogRepository.save(log);
        } catch (Exception e) {
            // 🆕 Audit log එක fail වුණත් Main Transaction එකට බලපාන්නේ නෑ
            System.err.println("Failed to save audit log: " + e.getMessage());
        }
    }
}