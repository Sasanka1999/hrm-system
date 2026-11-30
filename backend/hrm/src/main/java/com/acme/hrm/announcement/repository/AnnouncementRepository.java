package com.acme.hrm.announcement.repository;

import com.acme.hrm.announcement.domain.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    // Admin ට ඔක්කොම බලන්න (IsDeleted -> Deleted)
    List<Announcement> findByCompanyIdAndDeletedFalseOrderByCreatedAtDesc(Long companyId);

    // Active Announcements (Expiry date එක අදට වඩා ලොකු ඒවා)
    List<Announcement> findByCompanyIdAndExpiryDateGreaterThanEqualAndDeletedFalseOrderByCreatedAtDesc(Long companyId, LocalDate date);

    // Popup වෙන්න ඕන ඒවා විතරක්
    List<Announcement> findByCompanyIdAndIsPopupTrueAndExpiryDateGreaterThanEqualAndDeletedFalseOrderByCreatedAtDesc(Long companyId, LocalDate date);
}