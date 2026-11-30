package com.acme.hrm.security.domain;

import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

@Getter
public class AppUserPrincipal implements UserDetails {

    private final Long id;
    private final Long companyId;
    private final Long branchId;
    private final Long employeeId;   // 🆕
    private final String username;
    private final String password;
    private final List<String> roleCodes;
    private final Collection<? extends GrantedAuthority> authorities;

    public AppUserPrincipal(User user, Long branchId) {
        this.id = user.getId();
        this.companyId = user.getCompany() != null ? user.getCompany().getId() : null;
        this.branchId = branchId;
        this.employeeId = user.getEmployeeId();   // 🆕
        this.username = user.getUsername();
        this.password = user.getPasswordHash();
        this.roleCodes = user.getRoles().stream().map(Role::getCode).toList();
        this.authorities = user.getRoles().stream()
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role.getCode()))
                .collect(Collectors.toList());
    }

    public boolean hasRole(String roleCode) {
        return roleCodes.contains(roleCode);
    }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public String getPassword() { return password; }
    @Override public String getUsername() { return username; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return true; }
}