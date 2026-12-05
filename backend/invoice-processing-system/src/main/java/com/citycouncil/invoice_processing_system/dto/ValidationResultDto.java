package com.citycouncil.invoice_processing_system.dto;

import java.util.ArrayList;
import java.util.List;

public class ValidationResultDto {
    
    private final List<String> warnings = new ArrayList<>();

    public void addWarning(String message) {
        if (message != null && !message.isBlank()) {
            warnings.add(message);
        }
    }

    public boolean hasWarnings() {
        return !warnings.isEmpty();
    }

    public List<String> getWarnings() {
        return warnings;
    }

    public String toSummaryString() {
        if (warnings.isEmpty()) {
            return "All validation checks passed.";
        }
        return String.join(" | ", warnings);
    }
}
