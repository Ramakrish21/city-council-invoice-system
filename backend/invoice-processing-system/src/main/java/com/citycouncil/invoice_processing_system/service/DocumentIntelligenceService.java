
package com.citycouncil.invoice_processing_system.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import com.citycouncil.invoice_processing_system.dto.ExtractedInvoiceDto;
import com.citycouncil.invoice_processing_system.dto.ExtractedLineItemDto;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class DocumentIntelligenceService {

    private static final Logger log =
            LoggerFactory.getLogger(DocumentIntelligenceService.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiUrl;
    private final String apiKey;
    private final String templateId;
    private final boolean mockMode;

    public DocumentIntelligenceService(
            ObjectMapper objectMapper,
            @Value("${app.parserbee.api-url:https://app.parserbee.com/api/v1/extract}") String apiUrl,
            @Value("${app.parserbee.api-key:}") String apiKey,
            @Value("${app.parserbee.template-id:}") String templateId,
            @Value("${app.parserbee.mock-mode:true}") boolean mockMode) {

        this.restClient = RestClient.create();
        this.objectMapper = objectMapper;
        this.apiUrl = apiUrl;
        this.apiKey = apiKey;
        this.templateId = templateId;
        this.mockMode = mockMode;

        log.info(
                "DocumentIntelligenceService initialized | mockMode={} | apiUrl={} | apiKeyConfigured={} | templateIdConfigured={}",
                mockMode,
                apiUrl,
                apiKey != null && !apiKey.isBlank(),
                templateId != null && !templateId.isBlank()
        );
    }

    public ExtractedInvoiceDto analyzeInvoice(
            byte[] fileBytes,
            String originalFileName) {

        if (mockMode) {
            log.warn("ParserBee running in MOCK MODE for file: {}", originalFileName);
            return buildMockResponse(originalFileName);
        }

        if (apiKey == null || apiKey.isBlank()
                || templateId == null || templateId.isBlank()) {

            log.error(
                    "ParserBee live mode is enabled, but credentials are missing! apiKeyConfigured={}, templateIdConfigured={}",
                    apiKey != null && !apiKey.isBlank(),
                    templateId != null && !templateId.isBlank()
            );

            throw new IllegalStateException(
                    "ParserBee live mode is enabled, but PARSERBEE_API_KEY or PARSERBEE_TEMPLATE_ID is missing."
            );
        }

        try {
            log.info(
                    "Sending '{}' ({} bytes) to ParserBee API: {} (template_id={})",
                    originalFileName,
                    fileBytes.length,
                    apiUrl,
                    templateId
            );

            MultiValueMap<String, Object> body =
                    new LinkedMultiValueMap<>();

            body.add("template_id", templateId);

            body.add("file", new ByteArrayResource(fileBytes) {
                @Override
                public String getFilename() {
                    return originalFileName != null
                            ? originalFileName
                            : "invoice.pdf";
                }
            });

            String rawJson = restClient.post()
                    .uri(apiUrl)
                    .header("x-api-key", apiKey)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            log.info(
                    "ParserBee raw response for '{}': {}",
                    originalFileName,
                    rawJson
            );

            return mapParserBeeResponse(rawJson);

        } catch (Exception ex) {
            log.error(
                    "ParserBee invoice extraction failed for file '{}': {}",
                    originalFileName,
                    ex.getMessage(),
                    ex
            );

            throw new RuntimeException(
                    "ParserBee extraction failed: " + ex.getMessage(),
                    ex
            );
        }
    }

    private ExtractedInvoiceDto mapParserBeeResponse(
            String rawJson) throws Exception {

        ExtractedInvoiceDto dto = new ExtractedInvoiceDto();
        dto.setMockData(false);

        if (rawJson == null || rawJson.isBlank()) {
            log.warn("ParserBee returned an empty response body.");
            return dto;
        }

        JsonNode root = objectMapper.readTree(rawJson);

        // Unwrap the ParserBee response envelope.
        JsonNode data = root.has("data") ? root.get("data")
                : root.has("result") ? root.get("result")
                : root.has("extracted_data") ? root.get("extracted_data")
                : root;

        dto.setVendorName(
                getText(data, "vendor_name", "vendorName", "supplier_name")
        );

        dto.setVendorAddress(
                getText(data, "vendor_address", "vendorAddress", "supplier_address")
        );

        dto.setVendorTaxId(
                getText(data, "vendor_tax_id", "vendorTaxId", "tax_id", "vat_number")
        );

        dto.setCustomerName(
                getText(data, "customer_name", "customerName", "bill_to")
        );

        dto.setCustomerAddress(
                getText(data, "customer_address", "customerAddress")
        );

        dto.setInvoiceNumber(
                getText(data, "invoice_number", "invoiceNumber", "invoice_id")
        );

        dto.setInvoiceDate(
                getDate(data, "invoice_date", "invoiceDate", "date")
        );

        dto.setDueDate(
                getDate(data, "due_date", "dueDate")
        );

        dto.setPurchaseOrderNumber(
                getText(data, "purchase_order_number", "purchase_order", "po_number")
        );

        dto.setSubtotal(
                getDecimal(data, 2, "subtotal", "sub_total")
        );

        dto.setTaxAmount(
                getDecimal(data, 2, "tax_amount", "total_tax", "tax", "vat")
        );

        dto.setInvoiceTotal(
                getDecimal(data, 2, "invoice_total", "total_amount", "total")
        );

        dto.setAmountDue(
                getDecimal(data, 2, "amount_due", "balance_due")
        );

        dto.setCurrency(
                getText(data, "currency", "currency_code")
        );

        extractConfidenceScores(root, data, dto);
        extractLineItems(data, dto);

        log.info(
                "Mapped ParserBee DTO | vendor='{}' | invoiceNo='{}' | total={} | items={}",
                dto.getVendorName(),
                dto.getInvoiceNumber(),
                dto.getInvoiceTotal(),
                dto.getItems().size()
        );

        return dto;
    }

    private void extractConfidenceScores(
            JsonNode root,
            JsonNode data,
            ExtractedInvoiceDto dto) {

        JsonNode confidenceNode = root.has("confidence")
                ? root.get("confidence")
                : data.has("confidence")
                    ? data.get("confidence")
                    : data.has("confidence_scores")
                        ? data.get("confidence_scores")
                        : null;

        if (confidenceNode != null && confidenceNode.isObject()) {

            // Jackson 3 uses properties() instead of fields().
            for (Map.Entry<String, JsonNode> entry
                    : confidenceNode.properties()) {

                if (entry.getValue().isNumber()) {
                    dto.getConfidenceScores().put(
                            entry.getKey(),
                            entry.getValue().asDouble()
                    );
                }
            }
        }
    }

    private void extractLineItems(
            JsonNode data,
            ExtractedInvoiceDto dto) {

        // Support both snake_case and camelCase response fields.
        JsonNode itemsNode = data.has("line_items")
                ? data.get("line_items")
                : data.has("lineItems")
                    ? data.get("lineItems")
                    : data.has("items")
                        ? data.get("items")
                        : null;

        if (itemsNode == null || !itemsNode.isArray()) {
            return;
        }

        for (JsonNode itemNode : itemsNode) {

            ExtractedLineItemDto item = new ExtractedLineItemDto();

            item.setDescription(
                    getText(itemNode, "description", "item_description", "name")
            );

            item.setQuantity(
                    getDecimal(itemNode, 3, "quantity", "qty")
            );

            item.setUnit(
                    getText(itemNode, "unit", "uom")
            );

            item.setUnitPrice(
                    getDecimal(itemNode, 2,
                            "unit_price", "unitPrice", "rate", "price")
            );

            item.setAmount(
                    getDecimal(itemNode, 2,
                            "amount", "line_total", "total", "totalPrice")
            );

            item.setProductCode(
                    getText(itemNode,
                            "product_code", "productCode", "sku", "code", "itemCode")
            );

            dto.getItems().add(item);
        }
    }

    private String getText(JsonNode node, String... keys) {

        for (String key : keys) {

            if (node != null && node.hasNonNull(key)) {

                JsonNode val = node.get(key);

                if (val.isObject() && val.hasNonNull("value")) {
                    val = val.get("value");
                }

                String text = val.asText().trim();

                if (!text.isEmpty()) {
                    return text;
                }
            }
        }

        return null;
    }

    private LocalDate getDate(JsonNode node, String... keys) {

        String text = getText(node, keys);

        if (text == null) {
            return null;
        }

        String dateValue = text.trim();

        try {
            // ISO date format: 2019-11-15 or timestamp starting with it.
            if (dateValue.length() >= 10
                    && dateValue.charAt(4) == '-') {

                return LocalDate.parse(dateValue.substring(0, 10));
            }

            // ParserBee date format: 11/15/2019.
            return LocalDate.parse(
                    dateValue,
                    DateTimeFormatter.ofPattern("MM/dd/yyyy")
            );

        } catch (DateTimeParseException ex) {

            log.warn(
                    "Could not parse date value '{}' from ParserBee response",
                    text
            );

            return null;
        }
    }

    private BigDecimal getDecimal(
            JsonNode node,
            int scale,
            String... keys) {

        String text = getText(node, keys);

        if (text == null) {
            return null;
        }

        try {
            // Remove currency symbols and commas.
            // Example: "$1,200.50" becomes "1200.50".
            String cleaned = text.replaceAll("[^0-9.-]", "");

            if (cleaned.isEmpty()) {
                return null;
            }

            return new BigDecimal(cleaned)
                    .setScale(scale, RoundingMode.HALF_UP);

        } catch (NumberFormatException ex) {

            log.warn(
                    "Could not parse numeric value '{}' from ParserBee response",
                    text
            );

            return null;
        }
    }

    /**
     * Explicit development/test mode response
     * when APP_AI_MOCK_MODE=true.
     */
    private ExtractedInvoiceDto buildMockResponse(
            String originalFileName) {

        ExtractedInvoiceDto dto = new ExtractedInvoiceDto();

        dto.setMockData(true);
        dto.setVendorName("Civic Roadworks Ltd [MOCK]");
        dto.setVendorAddress("42 Council Way, Civic District");
        dto.setVendorTaxId("GB-99887766");
        dto.setCustomerName("City Council Accounts Dept");
        dto.setInvoiceNumber("INV-MOCK-1001");
        dto.setInvoiceDate(LocalDate.now().minusDays(5));
        dto.setDueDate(LocalDate.now().plusDays(25));
        dto.setPurchaseOrderNumber("PO-2026-441");

        dto.setSubtotal(new BigDecimal("1000.00"));
        dto.setTaxAmount(new BigDecimal("200.00"));
        dto.setInvoiceTotal(new BigDecimal("1200.00"));
        dto.setAmountDue(new BigDecimal("1200.00"));
        dto.setCurrency("GBP");

        ExtractedLineItemDto item = new ExtractedLineItemDto();

        item.setDescription(
                "Road surface repair - Sector 4 (" + originalFileName + ")"
        );

        item.setQuantity(new BigDecimal("10.000"));
        item.setUnit("hrs");
        item.setUnitPrice(new BigDecimal("100.00"));
        item.setAmount(new BigDecimal("1000.00"));
        item.setProductCode("RD-400");

        dto.getItems().add(item);

        dto.getConfidenceScores().put("vendor_name", 0.95);
        dto.getConfidenceScores().put("invoice_number", 0.94);
        dto.getConfidenceScores().put("invoice_date", 0.92);
        dto.getConfidenceScores().put("invoice_total", 0.97);

        return dto;
    }
}
