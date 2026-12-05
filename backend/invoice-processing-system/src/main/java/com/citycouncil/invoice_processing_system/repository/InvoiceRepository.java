package com.citycouncil.invoice_processing_system.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.entity.InvoiceStatus;

public interface InvoiceRepository extends JpaRepository<Invoice, Long>, JpaSpecificationExecutor<Invoice> {

    long countByStatus(InvoiceStatus status);

    List<Invoice> findTop10ByOrderByCreatedAtDesc();

    List<Invoice> findByStatusOrderByCreatedAtDesc(InvoiceStatus status);

    List<Invoice> findByDocumentHashAndIdNot(String documentHash, Long id);

    List<Invoice> findByInvoiceNumberIgnoreCaseAndIdNot(String invoiceNumber, Long id);

    List<Invoice> findByInvoiceDateAndInvoiceTotalAndIdNot(LocalDate invoiceDate, BigDecimal invoiceTotal, Long id);
    
}
