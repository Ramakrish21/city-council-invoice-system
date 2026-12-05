package com.citycouncil.invoice_processing_system.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.citycouncil.invoice_processing_system.dto.ValidationResultDto;
import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.entity.InvoiceItem;

@Service
public class InvoiceValidationService {
    
    private final double confidenceThreshold;
    private final BigDecimal roundingTolerance;

    public InvoiceValidationService(
            @Value("${app.validation.confidence-threshold:0.85}") double confidenceThreshold,
            @Value("${app.validation.rounding-tolerance:0.05}") BigDecimal roundingTolerance) {
        this.confidenceThreshold = confidenceThreshold;
        this.roundingTolerance = roundingTolerance;
    }

    public ValidationResultDto validate(Invoice invoice, Map<String, Double> confidenceScores) {
        ValidationResultDto result = new ValidationResultDto();

        validateRequiredFields(invoice, result);
        validateConfidenceScores(confidenceScores, result);
        validateFinancials(invoice, result);
        validateDates(invoice, result);

        return result;
    }

    private void validateRequiredFields(Invoice invoice, ValidationResultDto result) {
        if (isBlank(invoice.getVendorName())) {
            result.addWarning("Missing required field: Vendor Name.");
        }
        if (isBlank(invoice.getInvoiceNumber())) {
            result.addWarning("Missing required field: Invoice Number.");
        }
        if (invoice.getInvoiceDate() == null) {
            result.addWarning("Missing required field: Invoice Date.");
        }
        if (invoice.getInvoiceTotal() == null) {
            result.addWarning("Missing required field: Invoice Total.");
        }
    }

    private void validateConfidenceScores(Map<String, Double> confidenceScores, ValidationResultDto result) {
        if (confidenceScores == null || confidenceScores.isEmpty()) {
            return;
        }
        for (Map.Entry<String, Double> entry : confidenceScores.entrySet()) {
            Double score = entry.getValue();
            if (score != null && score < confidenceThreshold) {
                result.addWarning(String.format(
                        "Low AI confidence on '%s' (%.0f%%; threshold is %.0f%%).",
                        entry.getKey(), score * 100, confidenceThreshold * 100));
            }
        }
    }

    private void validateFinancials(Invoice invoice, ValidationResultDto result) {
        BigDecimal subtotal = invoice.getSubtotal();
        BigDecimal tax = invoice.getTaxAmount();
        BigDecimal total = invoice.getInvoiceTotal();
        BigDecimal amountDue = invoice.getAmountDue();
        List<InvoiceItem> items = invoice.getItems();

        // 1. Check line items sum against subtotal
        if (items != null && !items.isEmpty() && subtotal != null) {
            BigDecimal itemsSum = items.stream()
                    .map(InvoiceItem::getAmount)
                    .filter(a -> a != null)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            if (!withinTolerance(itemsSum, subtotal)) {
                result.addWarning(String.format(
                        "Line items sum (%s) does not match subtotal (%s).",
                        itemsSum, subtotal));
            }
        }

        // 2. Check subtotal + tax against invoice total
        if (subtotal != null && total != null) {
            BigDecimal effectiveTax = tax != null ? tax : BigDecimal.ZERO;
            BigDecimal expectedTotal = subtotal.add(effectiveTax);

            if (!withinTolerance(expectedTotal, total)) {
                result.addWarning(String.format(
                        "Subtotal (%s) + Tax (%s) = %s does not match Invoice Total (%s).",
                        subtotal, effectiveTax, expectedTotal, total));
            }
        }

        // 3. Check amount due against invoice total when both are present
        if (amountDue != null && total != null && !withinTolerance(amountDue, total)) {
            result.addWarning(String.format(
                    "Amount Due (%s) differs from Invoice Total (%s).",
                    amountDue, total));
        }

        // 4. Reject negative totals
        if (total != null && total.compareTo(BigDecimal.ZERO) < 0) {
            result.addWarning("Invoice Total is negative (" + total + ").");
        }
    }

    private void validateDates(Invoice invoice, ValidationResultDto result) {
        if (invoice.getInvoiceDate() != null && invoice.getDueDate() != null) {
            if (invoice.getDueDate().isBefore(invoice.getInvoiceDate())) {
                result.addWarning(String.format(
                        "Due Date (%s) is earlier than Invoice Date (%s).",
                        invoice.getDueDate(), invoice.getInvoiceDate()));
            }
        }
    }

    private boolean withinTolerance(BigDecimal a, BigDecimal b) {
        return a.subtract(b).abs().compareTo(roundingTolerance) <= 0;
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
