package com.citycouncil.invoice_processing_system.service;

import com.citycouncil.invoice_processing_system.entity.ApprovalHistory;
import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.entity.InvoiceStatus;
import com.citycouncil.invoice_processing_system.repository.ApprovalHistoryRepository;
import com.citycouncil.invoice_processing_system.repository.InvoiceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ApprovalService {

    private final InvoiceRepository invoiceRepository;
    private final ApprovalHistoryRepository historyRepository;

    public ApprovalService(InvoiceRepository invoiceRepository, ApprovalHistoryRepository historyRepository) {
        this.invoiceRepository = invoiceRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public Invoice approveInvoice(Long id, String performedBy, String comments) {
        Invoice invoice = findInvoice(id);
        InvoiceStatus previous = invoice.getStatus();

        if (previous == InvoiceStatus.DUPLICATE_FLAGGED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Duplicate-flagged invoices cannot be approved until the duplicate alert is dismissed.");
        }
        if (previous == InvoiceStatus.PROCESSING || previous == InvoiceStatus.FAILED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cannot approve an invoice in " + previous + " status.");
        }

        invoice.setStatus(InvoiceStatus.APPROVED);
        Invoice saved = invoiceRepository.save(invoice);
        saveHistory(saved, "APPROVED", performedBy,
                isBlank(comments) ? "Approved for payment." : comments, previous, InvoiceStatus.APPROVED);
        return saved;
    }

    @Transactional
    public Invoice rejectInvoice(Long id, String performedBy, String comments) {
        if (isBlank(comments)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A rejection reason is required.");
        }
        Invoice invoice = findInvoice(id);
        InvoiceStatus previous = invoice.getStatus();

        invoice.setStatus(InvoiceStatus.REJECTED);
        Invoice saved = invoiceRepository.save(invoice);
        saveHistory(saved, "REJECTED", performedBy, comments, previous, InvoiceStatus.REJECTED);
        return saved;
    }

    @Transactional
    public Invoice saveReview(Long id, String performedBy, String comments) {
        Invoice invoice = findInvoice(id);
        InvoiceStatus current = invoice.getStatus();
        saveHistory(invoice, "REVIEWED", performedBy,
                isBlank(comments) ? "Reviewed by clerk." : comments, current, current);
        return invoice;
    }

    public List<Invoice> getPotentialDuplicates() {
        return invoiceRepository.findByStatusOrderByCreatedAtDesc(InvoiceStatus.DUPLICATE_FLAGGED);
    }

    @Transactional
    public Invoice confirmDuplicate(Long id, String performedBy, String comments) {
        Invoice invoice = findInvoice(id);
        InvoiceStatus previous = invoice.getStatus();
        if (previous != InvoiceStatus.DUPLICATE_FLAGGED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invoice is not flagged as a duplicate.");
        }

        invoice.setStatus(InvoiceStatus.REJECTED);
        Invoice saved = invoiceRepository.save(invoice);
        saveHistory(saved, "DUPLICATE_CONFIRMED", performedBy,
                isBlank(comments) ? "Confirmed as duplicate invoice." : comments, previous, InvoiceStatus.REJECTED);
        return saved;
    }

    @Transactional
    public Invoice dismissDuplicate(Long id, String performedBy, String comments) {
        if (isBlank(comments)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A reason is required to dismiss a duplicate alert.");
        }
        Invoice invoice = findInvoice(id);
        InvoiceStatus previous = invoice.getStatus();
        if (previous != InvoiceStatus.DUPLICATE_FLAGGED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invoice is not flagged as a duplicate.");
        }

        invoice.setDuplicateOfInvoiceId(null);
        invoice.setStatus(InvoiceStatus.NEEDS_REVIEW);
        Invoice saved = invoiceRepository.save(invoice);
        saveHistory(saved, "DUPLICATE_DISMISSED", performedBy, comments, previous, InvoiceStatus.NEEDS_REVIEW);
        return saved;
    }

    private Invoice findInvoice(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found: " + id));
    }

    private void saveHistory(Invoice invoice, String action, String performedBy,
                             String comments, InvoiceStatus previous, InvoiceStatus next) {
        ApprovalHistory history = new ApprovalHistory();
        history.setInvoice(invoice);
        history.setAction(action);
        history.setPerformedBy(isBlank(performedBy) ? "Clerk" : performedBy);
        history.setComments(comments);
        history.setPreviousStatus(previous);
        history.setNewStatus(next);
        historyRepository.save(history);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}