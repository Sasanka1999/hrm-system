package com.acme.hrm.employee.dto;

import java.util.List;

public record BulkUploadResponse(
        int successCount,
        int skippedCount,
        int failedCount,
        List<String> errors,
        List<String> warnings
) {}