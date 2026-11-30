package com.acme.hrm.security.repository;

import com.acme.hrm.security.domain.PasswordReset;
import com.acme.hrm.security.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PasswordResetRepository extends JpaRepository<PasswordReset, Long> {

    // 1. පරණ method එක (ඔබේ ප්‍රොජෙක්ට් එකේ තියෙන එක)
    Optional<PasswordReset> findTopByUserIdAndOtpAndUsedFalseOrderByCreatedAtDesc(Long userId, String otp);

    // 2. 🆕 අලුත් method එක (Email Link එකෙන් එන Token එක හොයාගන්න)
    Optional<PasswordReset> findTopByOtpAndUsedFalseOrderByCreatedAtDesc(String otp);

    // 3. 🆕 පරණ Token එකක් තියෙනවා නම් ඒක delete කරන්න (User එකෙන් හොයාගන්න)
    Optional<PasswordReset> findByUser(User user);
}