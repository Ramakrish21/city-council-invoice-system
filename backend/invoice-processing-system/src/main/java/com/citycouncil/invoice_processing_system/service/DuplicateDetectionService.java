package com.citycouncil.invoice_processing_system.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.citycouncil.invoice_processing_system.dto.DuplicateCheckResultDto;
import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.repository.InvoiceRepository;

@Service
public class DuplicateDetectionService {
    
    private final InvoiceRepository invoiceRepository;

    public DuplicateDetectionService(InvoiceRepository invoiceRepository) {
        this.invoiceRepository = invoiceRepository;
    }

    public DuplicateCheckResultDto checkForDuplicates(Invoice candidate) {
        Long excludeId = candidate.getId() != null ? candidate.getId() : -1L;

        // Rule 1: Exact file hash match (identical document uploaded again)
        if (candidate.getDocumentHash() != null && !candidate.getDocumentHash().isBlank()) {
            List<Invoice> hashMatches = invoiceRepository.findByDocumentHashAndIdNot(
                    candidate.getDocumentHash(), excludeId);
            if (!hashMatches.isEmpty()) {
                Invoice match = hashMatches.get(0);
                return DuplicateCheckResultDto.found(
                        match.getId(),
                        "Identical file already uploaded as Invoice #" + match.getId()
                                + " (" + match.getOriginalFileName() + ").");
            }
        }

        String normalizedCandidateVendor = normalizeVendor(candidate.getVendorName());

        // Rule 2: Same normalized vendor + same invoice number (strong duplicate)
        if (!normalizedCandidateVendor.isEmpty()
                && candidate.getInvoiceNumber() != null
                && !candidate.getInvoiceNumber().isBlank()) {

            List<Invoice> numberMatches = invoiceRepository.findByInvoiceNumberIgnoreCaseAndIdNot(
                    candidate.getInvoiceNumber().trim(), excludeId);

            for (Invoice existing : numberMatches) {
                if (normalizedCandidateVendor.equals(normalizeVendor(existing.getVendorName()))) {
                    return DuplicateCheckResultDto.found(
                            existing.getId(),
                            "Same vendor ('" + existing.getVendorName()
                                    + "') and invoice number ('" + existing.getInvoiceNumber()
                                    + "') as Invoice #" + existing.getId() + ".");
                }
            }
        }

        // Rule 3: Same normalized vendor + same invoice date + same total
        if (!normalizedCandidateVendor.isEmpty()
                && candidate.getInvoiceDate() != null
                && candidate.getInvoiceTotal() != null) {

            List<Invoice> dateTotalMatches = invoiceRepository.findByInvoiceDateAndInvoiceTotalAndIdNot(
                    candidate.getInvoiceDate(), candidate.getInvoiceTotal(), excludeId);

            for (Invoice existing : dateTotalMatches) {
                if (normalizedCandidateVendor.equals(normalizeVendor(existing.getVendorName()))) {
                    return DuplicateCheckResultDto.found(
                            existing.getId(),
                            "Same vendor ('" + existing.getVendorName()
                                    + "'), date (" + existing.getInvoiceDate()
                                    + "), and total (" + existing.getInvoiceTotal()
                                    + ") as Invoice #" + existing.getId() + ".");
                }
            }
        }

        return DuplicateCheckResultDto.noDuplicate();
    }

    /**
     * Normalizes vendor names for reliable comparison:
     * "Civic Roadworks Ltd." -> "civic roadworks"
     */
    public String normalizeVendor(String vendorName) {
        if (vendorName == null) {
            return "";
        }
        String cleaned = vendorName.toLowerCase()
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\b(ltd|limited|inc|incorporated|llc|plc|corp|corporation|co)\\b", "")
                .replaceAll("\\s+", " ")
                .trim();
        return cleaned;
    }
}
