package com.acme.hrm.security.service;

import com.acme.hrm.employee.domain.Employee;
import com.acme.hrm.employee.repository.EmployeeRepository;
import com.acme.hrm.security.domain.AppUserPrincipal;
import com.acme.hrm.security.domain.User;
import com.acme.hrm.security.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository; // Branch ID එක ගන්න

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

        // User ව Employee කෙනෙක් එක්ක link කරලා නම්, එයාගේ Branch ID එක ගන්නවා
        Long branchId = null;
        if (user.getEmployeeId() != null) {
            branchId = employeeRepository.findById(user.getEmployeeId())
                    .map(emp -> emp.getBranch() != null ? emp.getBranch().getId() : null)
                    .orElse(null);
        }

        return new AppUserPrincipal(user, branchId);
    }
}