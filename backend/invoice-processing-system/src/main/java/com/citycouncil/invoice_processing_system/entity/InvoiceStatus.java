package com.citycouncil.invoice_processing_system.entity;

// Practice change: Learning Git branching and Pull Requests
public enum InvoiceStatus {
    PROCESSING,
    EXTRACTED,
    NEEDS_REVIEW,
    DUPLICATE_FLAGGED,
    APPROVED,
    REJECTED,
    FAILED
}