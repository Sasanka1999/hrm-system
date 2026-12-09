package com.acme.hrm.security.service;

import com.acme.hrm.common.service.AuditLogService;
import com.acme.hrm.common.service.EmailService;
import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.security.domain.PasswordReset;
import com.acme.hrm.security.domain.Role;
import com.acme.hrm.security.domain.RolePermission;
import com.acme.hrm.security.domain.User;
import com.acme.hrm.security.dto.*;
import com.acme.hrm.security.repository.PasswordResetRepository;
import com.acme.hrm.security.repository.RoleRepository;
import com.acme.hrm.security.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CompanyRepository companyRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final PasswordResetRepository passwordResetRepository;
    private final EmailService emailService;
    private final EmployeeRepository employeeRepository;
    private final AuditLogService auditLogService; // 🆕 එකතු කළා

    @Transactional
    public String register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.username())) {
            throw new RuntimeException("Username already exists");
        }

        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found"));

        Role role = roleRepository.findByCode(request.roleCode() != null ? request.roleCode() : "EMPLOYEE")
                .orElseThrow(() -> new RuntimeException("Role not found"));

        User user = User.builder()
                .company(company)
                .username(request.username())
                .email(request.email())
                .passwordHash(passwordEncoder.encode(request.password()))
                .firstName(request.firstName())
                .lastName(request.lastName())
                .build();

        user.getRoles().add(role);
        userRepository.save(user);

        return "User registered successfully";
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.username())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new RuntimeException("Invalid password");
        }

        String jwtToken = jwtService.generateToken(user.getUsername());
        Set<String> roles = user.getRoles().stream().map(Role::getCode).collect(Collectors.toSet());

        Map<String, MenuPermission> permissions = new HashMap<>();
        for (Role role : user.getRoles()) {
            for (RolePermission rp : role.getPermissions()) {
                String menuCode = rp.getMenu().getCode();
                MenuPermission existing = permissions.getOrDefault(menuCode, new MenuPermission(false, false, false, false));
                permissions.put(menuCode, new MenuPermission(
                        existing.view() || rp.isCanView(),
                        existing.add() || rp.isCanAdd(),
                        existing.update() || rp.isCanUpdate(),
                        existing.delete() || rp.isCanDelete()
                ));
            }
        }

        String firstName = "";
        String lastName = "";
        String fullName = user.getUsername();
        Double branchLat = null;
        Double branchLng = null;
        Integer geofence = 100;

        if (user.getEmployeeId() != null) {
            Employee emp = employeeRepository.findById(user.getEmployeeId()).orElse(null);
            if (emp != null) {
                firstName = emp.getFirstName();
                lastName = emp.getLastName();
                fullName = emp.getFirstName() + " " + emp.getLastName();

                if (emp.getBranch() != null) {
                    if (emp.getBranch().getLatitude() != null) {
                        branchLat = emp.getBranch().getLatitude().doubleValue();
                    }
                    if (emp.getBranch().getLongitude() != null) {
                        branchLng = emp.getBranch().getLongitude().doubleValue();
                    }
                    geofence = emp.getBranch().getGeofenceRadius();
                }
            }
        }

        // 🆕 LOGIN SUCCESS LOG එක
        auditLogService.log("LOGIN", "AUTH", user.getId(), null, "User logged in successfully from IP");

        return new AuthResponse(
                jwtToken,
                user.getUsername(),
                user.getEmail(),
                roles,
                permissions,
                user.getEmployeeId(),
                firstName,
                lastName,
                fullName,
                branchLat,
                branchLng,
                geofence
        );
    }

    @Transactional
    public String forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new RuntimeException("User with this email not found"));

        String token = UUID.randomUUID().toString();

        PasswordReset reset = PasswordReset.builder()
                .user(user)
                .otp(token)
                .expiryDate(LocalDateTime.now().plusHours(1))
                .build();
        passwordResetRepository.save(reset);

        String resetLink = "https://hrm.monikgroup.lk/reset-password?token=" + token;
        String companyName = user.getCompany() != null
                && user.getCompany().getName() != null
                && !user.getCompany().getName().isBlank()
                ? user.getCompany().getName()
                : "Monik Group of Companies";

        String emailBody = "Hello " + user.getFirstName() + ",\n\n" +
                "You requested to reset your password. Click the link below:\n\n" +
                resetLink + "\n\n" +
                "This link will expire in 1 hour.\n\n" +
                "If you did not request this, please ignore this email.\n\n" +
                "Thank you,\n" + companyName + " HR Team";

        String subject = companyName + " - Password Reset Request";

        emailService.sendEmail(
                user.getEmail(),
                subject,
                emailBody,
                companyName
        );

        return "Password reset link sent to your email";
    }

    @Transactional
    public String resetPassword(ResetPasswordRequest request) {
        PasswordReset reset = passwordResetRepository
                .findTopByOtpAndUsedFalseOrderByCreatedAtDesc(request.otp())
                .orElseThrow(() -> new RuntimeException("Invalid or expired reset token"));

        if (reset.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Reset token has expired");
        }

        User user = reset.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        reset.setUsed(true);
        passwordResetRepository.save(reset);

        return "Password reset successfully";
    }
}
