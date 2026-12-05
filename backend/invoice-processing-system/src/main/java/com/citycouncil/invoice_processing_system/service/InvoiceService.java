package com.citycouncil.invoice_processing_system.service;

import com.citycouncil.invoice_processing_system.dto.DuplicateCheckResultDto;
import com.citycouncil.invoice_processing_system.dto.ExtractedInvoiceDto;
import com.citycouncil.invoice_processing_system.dto.ExtractedLineItemDto;
import com.citycouncil.invoice_processing_system.dto.ValidationResultDto;
import com.citycouncil.invoice_processing_system.entity.*;
import com.citycouncil.invoice_processing_system.entity.ApprovalHistory;
import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.repository.ApprovalHistoryRepository;
import com.citycouncil.invoice_processing_system.repository.InvoiceDocumentRepository;
import com.citycouncil.invoice_processing_system.repository.InvoiceRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.util.*;

@Service
public class InvoiceService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "application/pdf", "image/jpeg", "image/jpg", "image/png"
    );

    private final InvoiceRepository invoiceRepository;
    private final InvoiceDocumentRepository documentRepository;
    private final ApprovalHistoryRepository historyRepository;
    private final DocumentIntelligenceService documentIntelligenceService;
    private final InvoiceValidationService validationService;
    private final DuplicateDetectionService duplicateDetectionService;
    private final Path uploadDir;

    public InvoiceService(
            InvoiceRepository invoiceRepository,
            InvoiceDocumentRepository documentRepository,
            ApprovalHistoryRepository historyRepository,
            DocumentIntelligenceService documentIntelligenceService,
            InvoiceValidationService validationService,
            DuplicateDetectionService duplicateDetectionService,
            @Value("${app.upload-dir:./uploads}") String uploadDir) {
        this.invoiceRepository = invoiceRepository;
        this.documentRepository = documentRepository;
        this.historyRepository = historyRepository;
        this.documentIntelligenceService = documentIntelligenceService;
        this.validationService = validationService;
        this.duplicateDetectionService = duplicateDetectionService;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional
    public Invoice uploadAndProcessInvoice(MultipartFile file) {
        validateUploadedFile(file);

        try {
            byte[] fileBytes = file.getBytes();
            String documentHash = computeSha256(fileBytes);
            String originalFileName = sanitizeFileName(file.getOriginalFilename());
            Path storedPath = saveFileToDisk(fileBytes, originalFileName);

            // 1. Save initial invoice record in PROCESSING state
            Invoice invoice = new Invoice();
            invoice.setOriginalFileName(originalFileName);
            invoice.setStoredFilePath(storedPath.toString());
            invoice.setDocumentHash(documentHash);
            invoice.setStatus(InvoiceStatus.PROCESSING);
            invoice = invoiceRepository.save(invoice);

            // 2. Save document metadata for secure preview
            InvoiceDocument doc = new InvoiceDocument();
            doc.setInvoice(invoice);
            doc.setOriginalFileName(originalFileName);
            doc.setStoredFilePath(storedPath.toString());
            doc.setContentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
            doc.setFileSize(file.getSize());
            doc.setDocumentHash(documentHash);
            documentRepository.save(doc);
            invoice.setDocument(doc);

            // 3. Extract data using ParserBee (or mock mode)
            ExtractedInvoiceDto extracted;
            try {
                extracted = documentIntelligenceService.analyzeInvoice(fileBytes, originalFileName);
            } catch (Exception ex) {
                invoice.setStatus(InvoiceStatus.FAILED);
                invoice.setValidationSummary("AI extraction failed: " + ex.getMessage());
                invoice = invoiceRepository.save(invoice);
                recordHistory(invoice, "EXTRACTION_FAILED", "SYSTEM", ex.getMessage(),
                        InvoiceStatus.PROCESSING, InvoiceStatus.FAILED);
                return invoice;
            }

            // 4. Populate extracted fields and line items
            applyExtractedData(invoice, extracted);

            // 5. Run duplicate detection and validation
            DuplicateCheckResultDto duplicateResult = duplicateDetectionService.checkForDuplicates(invoice);
            ValidationResultDto validationResult = validationService.validate(invoice, extracted.getConfidenceScores());

            StringBuilder summary = new StringBuilder();
            if (extracted.isMockData()) {
                summary.append("[MOCK AI MODE] ");
            }

            if (duplicateResult.isDuplicate()) {
                invoice.setStatus(InvoiceStatus.DUPLICATE_FLAGGED);
                invoice.setDuplicateOfInvoiceId(duplicateResult.getMatchingInvoiceId());
                summary.append("DUPLICATE ALERT: ").append(duplicateResult.getReason());
                if (validationResult.hasWarnings()) {
                    summary.append(" | ").append(validationResult.toSummaryString());
                }
            } else if (validationResult.hasWarnings()) {
                invoice.setStatus(InvoiceStatus.NEEDS_REVIEW);
                summary.append(validationResult.toSummaryString());
            } else {
                invoice.setStatus(InvoiceStatus.EXTRACTED);
                summary.append(validationResult.toSummaryString());
            }

            invoice.setValidationSummary(summary.toString());
            invoice = invoiceRepository.save(invoice);

            recordHistory(invoice, "UPLOADED", "SYSTEM",
                    "Invoice uploaded and processed. Status: " + invoice.getStatus(),
                    InvoiceStatus.PROCESSING, invoice.getStatus());

            return invoice;
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to store uploaded file: " + ex.getMessage());
        }
    }

    public Page<Invoice> getInvoices(
            InvoiceStatus status,
            String vendorName,
            String invoiceNumber,
            LocalDate fromDate,
            LocalDate toDate,
            BigDecimal minTotal,
            BigDecimal maxTotal,
            Pageable pageable) {

        Specification<Invoice> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (vendorName != null && !vendorName.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("vendorName")), "%" + vendorName.toLowerCase() + "%"));
            }
            if (invoiceNumber != null && !invoiceNumber.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("invoiceNumber")), "%" + invoiceNumber.toLowerCase() + "%"));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("invoiceDate"), fromDate));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("invoiceDate"), toDate));
            }
            if (minTotal != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("invoiceTotal"), minTotal));
            }
            if (maxTotal != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("invoiceTotal"), maxTotal));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return invoiceRepository.findAll(spec, pageable);
    }

    public Invoice getInvoiceById(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found: " + id));
    }

    public InvoiceDocument getInvoiceDocument(Long invoiceId) {
        return documentRepository.findByInvoiceId(invoiceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Document not found for invoice: " + invoiceId));
    }

    @Transactional
    public Invoice updateInvoice(Long id, Invoice updated, String performedBy, String comments) {
        Invoice existing = getInvoiceById(id);
        if (existing.getStatus() == InvoiceStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Approved invoices cannot be edited.");
        }

        InvoiceStatus previousStatus = existing.getStatus();

        existing.setVendorName(updated.getVendorName());
        existing.setVendorAddress(updated.getVendorAddress());
        existing.setVendorTaxId(updated.getVendorTaxId());
        existing.setCustomerName(updated.getCustomerName());
        existing.setInvoiceNumber(updated.getInvoiceNumber());
        existing.setInvoiceDate(updated.getInvoiceDate());
        existing.setDueDate(updated.getDueDate());
        existing.setPurchaseOrderNumber(updated.getPurchaseOrderNumber());
        existing.setSubtotal(updated.getSubtotal());
        existing.setTaxAmount(updated.getTaxAmount());
        existing.setInvoiceTotal(updated.getInvoiceTotal());
        existing.setAmountDue(updated.getAmountDue());
        existing.setCurrency(updated.getCurrency());

        // Re-validate after clerk edits
        ValidationResultDto validationResult = validationService.validate(existing, null);
        DuplicateCheckResultDto duplicateResult = duplicateDetectionService.checkForDuplicates(existing);

        if (duplicateResult.isDuplicate()) {
            existing.setStatus(InvoiceStatus.DUPLICATE_FLAGGED);
            existing.setDuplicateOfInvoiceId(duplicateResult.getMatchingInvoiceId());
            existing.setValidationSummary("DUPLICATE ALERT: " + duplicateResult.getReason());
        } else if (validationResult.hasWarnings()) {
            existing.setStatus(InvoiceStatus.NEEDS_REVIEW);
            existing.setDuplicateOfInvoiceId(null);
            existing.setValidationSummary(validationResult.toSummaryString());
        } else {
            existing.setStatus(InvoiceStatus.EXTRACTED);
            existing.setDuplicateOfInvoiceId(null);
            existing.setValidationSummary(validationResult.toSummaryString());
        }

        Invoice saved = invoiceRepository.save(existing);
        recordHistory(saved, "EDITED",
                (performedBy != null && !performedBy.isBlank()) ? performedBy : "Clerk",
                (comments != null && !comments.isBlank()) ? comments : "Extracted fields manually updated.",
                previousStatus, saved.getStatus());
        return saved;
    }

    @Transactional
    public void deleteInvoice(Long id) {
        Invoice existing = getInvoiceById(id);
        if (existing.getStatus() == InvoiceStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Approved invoices cannot be deleted.");
        }
        invoiceRepository.delete(existing);
    }

    private void validateUploadedFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Uploaded file cannot be empty.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unsupported file type. Only PDF, JPG, JPEG, and PNG are allowed.");
        }
    }

    private Path saveFileToDisk(byte[] fileBytes, String originalFileName) throws IOException {
        Files.createDirectories(uploadDir);
        String uniqueName = UUID.randomUUID() + "_" + originalFileName;
        Path target = uploadDir.resolve(uniqueName).normalize();
        Files.write(target, fileBytes);
        return target;
    }

    private String sanitizeFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return "invoice.pdf";
        }
        return fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String computeSha256(byte[] data) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(data);
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new RuntimeException("Failed to compute SHA-256 hash", ex);
        }
    }

    private void applyExtractedData(Invoice invoice, ExtractedInvoiceDto dto) {
        invoice.setVendorName(dto.getVendorName());
        invoice.setVendorAddress(dto.getVendorAddress());
        invoice.setVendorTaxId(dto.getVendorTaxId());
        invoice.setCustomerName(dto.getCustomerName());
        invoice.setInvoiceNumber(dto.getInvoiceNumber());
        invoice.setInvoiceDate(dto.getInvoiceDate());
        invoice.setDueDate(dto.getDueDate());
        invoice.setPurchaseOrderNumber(dto.getPurchaseOrderNumber());
        invoice.setSubtotal(dto.getSubtotal());
        invoice.setTaxAmount(dto.getTaxAmount());
        invoice.setInvoiceTotal(dto.getInvoiceTotal());
        invoice.setAmountDue(dto.getAmountDue());
        invoice.setCurrency(dto.getCurrency());

        if (dto.getItems() != null) {
            for (ExtractedLineItemDto itemDto : dto.getItems()) {
                InvoiceItem item = new InvoiceItem();
                item.setDescription(itemDto.getDescription());
                item.setQuantity(itemDto.getQuantity());
                item.setUnit(itemDto.getUnit());
                item.setUnitPrice(itemDto.getUnitPrice());
                item.setAmount(itemDto.getAmount());
                item.setProductCode(itemDto.getProductCode());
                invoice.addItem(item);
            }
        }
    }

    private void recordHistory(Invoice invoice, String action, String performedBy,
                               String comments, InvoiceStatus previous, InvoiceStatus next) {
        ApprovalHistory history = new ApprovalHistory();
        history.setInvoice(invoice);
        history.setAction(action);
        history.setPerformedBy(performedBy);
        history.setComments(comments);
        history.setPreviousStatus(previous);
        history.setNewStatus(next);
        historyRepository.save(history);
    }
}