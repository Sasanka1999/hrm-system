package com.acme.hrm.asset.repository;

import com.acme.hrm.asset.domain.AssetCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AssetCategoryRepository extends JpaRepository<AssetCategory, Long> {
    // 🆕 Company එකට අදාළ method එක අයින් කළා. දැන් findAll() පාවිච්චි කරනවා.
}