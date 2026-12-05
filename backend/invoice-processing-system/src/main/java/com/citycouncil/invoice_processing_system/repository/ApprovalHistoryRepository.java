package com.citycouncil.invoice_processing_system.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.citycouncil.invoice_processing_system.entity.ApprovalHistory;

@Repository
public interface ApprovalHistoryRepository extends JpaRepository<ApprovalHistory, Long> {
    List<ApprovalHistory> findByInvoiceIdOrderByCreatedAtDesc(Long invoiceId);
    List<ApprovalHistory> findTop20ByOrderByCreatedAtDesc();
}
