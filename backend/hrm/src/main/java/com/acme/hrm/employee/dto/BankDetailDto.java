package com.acme.hrm.employee.dto;

public record BankDetailDto(
        String bankName,
        String branchName,
        String accountNumber,
        String accountHolderName
) {}