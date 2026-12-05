package com.citycouncil.invoice_processing_system.repository;

import com.citycouncil.invoice_processing_system.entity.InvoiceDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InvoiceDocumentRepository extends JpaRepository<InvoiceDocument, Long> {
    Optional<InvoiceDocument> findByInvoiceId(Long invoiceId);
}
