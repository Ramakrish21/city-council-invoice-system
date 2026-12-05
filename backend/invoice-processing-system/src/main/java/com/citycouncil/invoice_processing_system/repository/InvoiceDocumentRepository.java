package com.citycouncil.invoice_processing_system.repository;

import com.citycouncil.invoice_processing_system.entity.InvoiceDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface InvoiceDocumentRepository extends JpaRepository<InvoiceDocument, Long> {
    Optional<InvoiceDocument> findByInvoiceId(Long invoiceId);
}
