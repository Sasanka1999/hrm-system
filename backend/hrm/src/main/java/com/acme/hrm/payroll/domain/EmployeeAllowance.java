package com.acme.hrm.payroll.domain;

import com.acme.hrm.common.persistence.BaseEntity;
import com.acme.hrm.employee.domain.Employee;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "employee_allowances")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployeeAllowance extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "allowance_name", nullable = false)
    private String allowanceName;

    @Column(nullable = false)
    private BigDecimal amount;

    // 0 නම් Main Payroll Run එකේදී ගෙවනවා. වෙන ඉලක්කමක් නම් (1-31) ඒ දවසේ ගෙවනවා.
    @Column(name = "payment_day")
    private Integer paymentDay = 0;

    @Column(name = "is_on_hold")
    private boolean isOnHold = false;

    @Column(name = "is_active")
    private boolean isActive = true;
}