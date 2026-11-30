package com.acme.hrm.security.service;

import com.acme.hrm.security.domain.AppUserPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class SecurityUtils {

    public static AppUserPrincipal getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AppUserPrincipal principal) {
            return principal;
        }
        return null;
    }

    // 🆕 Super Admin ද කියලා බලන්න මේක එකතු කළා
    public static boolean isSuperAdmin() {
        AppUserPrincipal user = getCurrentUser();
        return user != null && user.hasRole("SUPER_ADMIN");
    }

    // හැම දේම බලන්න පුළුවන්ද? (SUPER_ADMIN, ADMIN, HR_EXECUTIVE)
    public static boolean isGlobalAccess() {
        AppUserPrincipal user = getCurrentUser();
        if (user == null) return false;
        // Roles වලින් GLOBAL scope එකක් තියෙනවද බලනවා
        return user.hasRole("SUPER_ADMIN") || user.hasRole("ADMIN") || user.hasRole("HR_EXECUTIVE");
    }

    public static Long getCurrentCompanyId() {
        AppUserPrincipal user = getCurrentUser();
        return user != null ? user.getCompanyId() : null;
    }

    public static Long getCurrentBranchId() {
        AppUserPrincipal user = getCurrentUser();
        return user != null ? user.getBranchId() : null;
    }
}