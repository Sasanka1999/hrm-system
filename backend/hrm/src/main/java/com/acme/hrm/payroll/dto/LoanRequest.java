package com.acme.hrm.payroll.dto;
import java.math.BigDecimal;
import java.time.LocalDate;
public record LoanRequest(
        String loanType, BigDecimal totalAmount, BigDecimal monthlyInstallment,
        LocalDate startDate, String notes
) {}