package com.citycouncil.invoice_processing_system.entity;

public enum InvoiceStatus {
    PROCESSING,
    EXTRACTED,
    NEEDS_REVIEW,
    DUPLICATE_FLAGGED,
    APPROVED,
    REJECTED,
    FAILED
}