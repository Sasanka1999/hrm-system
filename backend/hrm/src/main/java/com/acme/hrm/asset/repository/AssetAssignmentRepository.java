package com.acme.hrm.asset.repository;

import com.acme.hrm.asset.domain.AssetAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssetAssignmentRepository extends JpaRepository<AssetAssignment, Long> {
    List<AssetAssignment> findByEmployeeIdAndDeletedFalse(Long employeeId);
    List<AssetAssignment> findByAssetIdAndStatusAndDeletedFalse(Long assetId, String status);

    List<AssetAssignment> findByAssetIdAndDeletedFalseOrderByAssignedDateDesc(Long assetId);

    long countByAssetIdAndStatusAndDeletedFalse(Long assetId, String status);
}
