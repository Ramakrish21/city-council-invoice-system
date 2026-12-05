package com.citycouncil.invoice_processing_system.service;

import com.citycouncil.invoice_processing_system.entity.ApprovalHistory;
import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.entity.InvoiceStatus;
import com.citycouncil.invoice_processing_system.repository.ApprovalHistoryRepository;
import com.citycouncil.invoice_processing_system.repository.InvoiceRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final InvoiceRepository invoiceRepository;
    private final ApprovalHistoryRepository historyRepository;

    public DashboardService(InvoiceRepository invoiceRepository, ApprovalHistoryRepository historyRepository) {
        this.invoiceRepository = invoiceRepository;
        this.historyRepository = historyRepository;
    }

    public Map<String, Long> getSummary() {
        long total = invoiceRepository.count();
        long extracted = invoiceRepository.countByStatus(InvoiceStatus.EXTRACTED);
        long needsReview = invoiceRepository.countByStatus(InvoiceStatus.NEEDS_REVIEW);
        long duplicateFlagged = invoiceRepository.countByStatus(InvoiceStatus.DUPLICATE_FLAGGED);
        long approved = invoiceRepository.countByStatus(InvoiceStatus.APPROVED);
        long rejected = invoiceRepository.countByStatus(InvoiceStatus.REJECTED);
        long failed = invoiceRepository.countByStatus(InvoiceStatus.FAILED);

        Map<String, Long> summary = new LinkedHashMap<>();
        summary.put("totalInvoices", total);
        summary.put("awaitingReview", extracted + needsReview);
        summary.put("approvedInvoices", approved);
        summary.put("rejectedInvoices", rejected);
        summary.put("potentialDuplicates", duplicateFlagged);
        summary.put("requiringAttention", needsReview + duplicateFlagged + failed);
        return summary;
    }

    public List<Invoice> getRecentInvoices() {
        return invoiceRepository.findTop10ByOrderByCreatedAtDesc();
    }

    public Map<String, Long> getStatusDistribution() {
        Map<String, Long> distribution = new LinkedHashMap<>();
        for (InvoiceStatus status : InvoiceStatus.values()) {
            distribution.put(status.name(), invoiceRepository.countByStatus(status));
        }
        return distribution;
    }

    public List<ApprovalHistory> getRecentActivity() {
        return historyRepository.findTop20ByOrderByCreatedAtDesc();
    }
}