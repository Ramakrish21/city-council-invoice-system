package com.citycouncil.invoice_processing_system.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ExtractedInvoiceDto {
    
    private String vendorName;
    private String vendorAddress;
    private String vendorTaxId;
    private String customerName;
    private String customerAddress;

    private String invoiceNumber;
    private LocalDate invoiceDate;
    private LocalDate dueDate;
    private String purchaseOrderNumber;

    private BigDecimal subtotal;
    private BigDecimal taxAmount;
    private BigDecimal invoiceTotal;
    private BigDecimal amountDue;
    private String currency;

    private List<ExtractedLineItemDto> items = new ArrayList<>();
    private Map<String, Double> confidenceScores = new HashMap<>();
    private boolean mockData;

    
    public String getVendorName() {
        return vendorName;
    }
    public void setVendorName(String vendorName) {
        this.vendorName = vendorName;
    }
    public String getVendorAddress() {
        return vendorAddress;
    }
    public void setVendorAddress(String vendorAddress) {
        this.vendorAddress = vendorAddress;
    }
    public String getVendorTaxId() {
        return vendorTaxId;
    }
    public void setVendorTaxId(String vendorTaxId) {
        this.vendorTaxId = vendorTaxId;
    }
    public String getCustomerName() {
        return customerName;
    }
    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }
    public String getCustomerAddress() {
        return customerAddress;
    }
    public void setCustomerAddress(String customerAddress) {
        this.customerAddress = customerAddress;
    }
    public String getInvoiceNumber() {
        return invoiceNumber;
    }
    public void setInvoiceNumber(String invoiceNumber) {
        this.invoiceNumber = invoiceNumber;
    }
    public LocalDate getInvoiceDate() {
        return invoiceDate;
    }
    public void setInvoiceDate(LocalDate invoiceDate) {
        this.invoiceDate = invoiceDate;
    }
    public LocalDate getDueDate() {
        return dueDate;
    }
    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }
    public String getPurchaseOrderNumber() {
        return purchaseOrderNumber;
    }
    public void setPurchaseOrderNumber(String purchaseOrderNumber) {
        this.purchaseOrderNumber = purchaseOrderNumber;
    }
    public BigDecimal getSubtotal() {
        return subtotal;
    }
    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal;
    }
    public BigDecimal getTaxAmount() {
        return taxAmount;
    }
    public void setTaxAmount(BigDecimal taxAmount) {
        this.taxAmount = taxAmount;
    }
    public BigDecimal getInvoiceTotal() {
        return invoiceTotal;
    }
    public void setInvoiceTotal(BigDecimal invoiceTotal) {
        this.invoiceTotal = invoiceTotal;
    }
    public BigDecimal getAmountDue() {
        return amountDue;
    }
    public void setAmountDue(BigDecimal amountDue) {
        this.amountDue = amountDue;
    }
    public String getCurrency() {
        return currency;
    }
    public void setCurrency(String currency) {
        this.currency = currency;
    }
    public List<ExtractedLineItemDto> getItems() {
        return items;
    }
    public void setItems(List<ExtractedLineItemDto> items) {
        this.items = items;
    }
    public Map<String, Double> getConfidenceScores() {
        return confidenceScores;
    }
    public void setConfidenceScores(Map<String, Double> confidenceScores) {
        this.confidenceScores = confidenceScores;
    }
    public boolean isMockData() {
        return mockData;
    }
    public void setMockData(boolean mockData) {
        this.mockData = mockData;
    }

    
}
