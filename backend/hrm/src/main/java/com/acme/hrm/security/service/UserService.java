package com.acme.hrm.security.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.organization.domain.Company;
import com.acme.hrm.organization.dto.CompanyResponse;
import com.acme.hrm.organization.repository.CompanyRepository;
import com.acme.hrm.organization.service.CompanyService;
import com.acme.hrm.security.domain.Role;
import com.acme.hrm.security.domain.User;
import com.acme.hrm.security.dto.UserRequest;
import com.acme.hrm.security.dto.UserResponse;
import com.acme.hrm.security.repository.RoleRepository;
import com.acme.hrm.security.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CompanyRepository companyRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final CompanyService companyService;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public List<UserResponse> getAll() {
        if (SecurityUtils.isSuperAdmin()) {
            return userRepository.findAll().stream()
                    .filter(u -> !u.isDeleted())
                    .map(this::mapToResponse)
                    .toList();
        }

        List<CompanyResponse> allowedCompanies = companyService.getAllCompanies();
        Set<Long> allowedCompanyIds = allowedCompanies.stream()
                .map(CompanyResponse::id)
                .collect(Collectors.toSet());

        return userRepository.findAll().stream()
                .filter(u -> !u.isDeleted())
                .filter(u -> u.getCompany() != null && allowedCompanyIds.contains(u.getCompany().getId()))
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public UserResponse create(UserRequest request) {
        if (userRepository.existsByUsername(request.username())) {
            throw new RuntimeException("Username already exists");
        }
        if (userRepository.existsByEmail(request.email())) {
            throw new RuntimeException("This Email (" + request.email() + ") is already used by another user.");
        }

        User user = new User();
        mapToEntity(user, request);

        if (request.password() == null || request.password().isBlank()) {
            throw new RuntimeException("Password is required for new user");
        }
        user.setPasswordHash(passwordEncoder.encode(request.password()));

        User savedUser = userRepository.save(user);
        syncToEmployee(savedUser);

        return mapToResponse(savedUser);
    }

    @Transactional
    public UserResponse update(Long id, UserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!user.getUsername().equals(request.username()) && userRepository.existsByUsername(request.username())) {
            throw new RuntimeException("Username already exists");
        }

        if (!user.getEmail().equals(request.email()) && userRepository.existsByEmail(request.email())) {
            throw new RuntimeException("This Email (" + request.email() + ") is already used by another user.");
        }

        mapToEntity(user, request);

        if (request.password() != null && !request.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }

        User updatedUser = userRepository.save(user);
        syncToEmployee(updatedUser);

        return mapToResponse(updatedUser);
    }

    @Transactional
    public void delete(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setDeleted(true);

        // 🆕 Email එක නිදහස් කිරීම (Unique Constraint එකට අහු නොවෙන්න)
        user.setEmail("deleted_" + System.currentTimeMillis() + "_" + user.getEmail());
        user.setUsername(user.getUsername() + "_deleted_" + System.currentTimeMillis());

        userRepository.save(user);
    }

    // 🆕 UPDATE COMPANY ACCESS METHOD
    @Transactional
    public void updateCompanyAccess(Long userId, List<Long> companyIds) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Set<Company> newCompanies = new HashSet<>();
        if (companyIds != null && !companyIds.isEmpty()) {
            newCompanies.addAll(companyRepository.findAllById(companyIds));
        }

        user.setAccessibleCompanies(newCompanies);
        userRepository.save(user);
    }

    private void syncToEmployee(User user) {
        if (user.getEmployeeId() != null) {
            employeeRepository.findById(user.getEmployeeId()).ifPresent(emp -> {
                boolean isChanged = false;

                if (user.getEmail() != null && !user.getEmail().equals(emp.getEmail())) {
                    emp.setEmail(user.getEmail());
                    isChanged = true;
                }
                if (user.getFirstName() != null && !user.getFirstName().equals(emp.getFirstName())) {
                    emp.setFirstName(user.getFirstName());
                    isChanged = true;
                }
                if (user.getLastName() != null && !user.getLastName().equals(emp.getLastName())) {
                    emp.setLastName(user.getLastName());
                    isChanged = true;
                }
                if (user.getUsername() != null && !user.getUsername().equals(emp.getEmpNo())) {
                    emp.setEmpNo(user.getUsername());
                    isChanged = true;
                }

                if (isChanged) {
                    employeeRepository.save(emp);
                }
            });
        }
    }

    private void mapToEntity(User user, UserRequest request) {
        // 🆕 Null Check එක මෙතනට දැම්මා
        if (request.companyId() != null) {
            Company company = companyRepository.findById(request.companyId())
                    .orElseThrow(() -> new RuntimeException("Company not found"));
            user.setCompany(company);
        } else {
            user.setCompany(null);
        }

        if (request.employeeId() != null) {
            Employee employee = employeeRepository.findById(request.employeeId())
                    .orElseThrow(() -> new RuntimeException("Employee not found"));
            user.setEmployeeId(employee.getId());
        } else {
            user.setEmployeeId(null);
        }

        user.setUsername(request.username());
        user.setEmail(request.email());
        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());

        Set<Role> roles = new HashSet<>();
        if (request.roleIds() != null) {
            roles = request.roleIds().stream()
                    .map(roleId -> roleRepository.findById(roleId)
                            .orElseThrow(() -> new RuntimeException("Role not found")))
                    .collect(Collectors.toSet());
        }
        user.setRoles(roles);
    }

    private UserResponse mapToResponse(User u) {
        String empName = null;
        if (u.getEmployeeId() != null) {
            empName = employeeRepository.findById(u.getEmployeeId())
                    .map(e -> e.getFirstName() + " " + e.getLastName())
                    .orElse(null);
        }

        String companyName = "N/A";
        Long companyId = null;
        try {
            if (u.getCompany() != null) {
                companyId = u.getCompany().getId();
                companyName = u.getCompany().getName();
            }
        } catch (Exception e) {
            companyName = "Deleted Company";
        }

        // 🆕 Accessible Company IDs ලිස්ට් එක හදමු
        List<Long> accessibleCompanyIds = u.getAccessibleCompanies() != null
                ? u.getAccessibleCompanies().stream().map(Company::getId).collect(Collectors.toList())
                : List.of();

        // Roles List එකක් විදියට ගන්නවා
        List<String> roleNames = u.getRoles().stream().map(Role::getName).collect(Collectors.toList());

        return new UserResponse(
                u.getId(),
                companyId,
                companyName,
                u.getEmployeeId(), empName,
                u.getUsername(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getStatus().name(),
                roleNames, // List<String>
                accessibleCompanyIds // 🆕 List<Long>
        );
    }

    @Transactional
    public void sendPasswordReset(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getEmail() == null || user.getEmail().isBlank()) {
            throw new RuntimeException("User does not have an email address configured.");
        }

        authService.forgotPassword(new com.acme.hrm.security.dto.ForgotPasswordRequest(user.getEmail()));
    }
}