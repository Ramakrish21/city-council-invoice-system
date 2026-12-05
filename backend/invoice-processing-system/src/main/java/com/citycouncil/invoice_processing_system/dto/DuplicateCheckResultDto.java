package com.citycouncil.invoice_processing_system.dto;

public class DuplicateCheckResultDto {
    
    private final boolean duplicate;
    private final Long matchingInvoiceId;
    private final String reason;

    private DuplicateCheckResultDto(boolean duplicate, Long matchingInvoiceId, String reason) {
        this.duplicate = duplicate;
        this.matchingInvoiceId = matchingInvoiceId;
        this.reason = reason;
    }

    public static DuplicateCheckResultDto noDuplicate() {
        return new DuplicateCheckResultDto(false, null, null);
    }

    public static DuplicateCheckResultDto found(Long matchingInvoiceId, String reason) {
        return new DuplicateCheckResultDto(true, matchingInvoiceId, reason);
    }

    public boolean isDuplicate() { return duplicate; }
    public Long getMatchingInvoiceId() { return matchingInvoiceId; }
    public String getReason() { return reason; }
}
