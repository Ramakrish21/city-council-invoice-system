
package com.citycouncil.invoice_processing_system.controller;

import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.service.ApprovalService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/invoices/{id}")
@CrossOrigin(origins = "${app.frontend-url:http://localhost:5173}")
public class ReviewController {

    private final ApprovalService approvalService;

    public ReviewController(ApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    @PostMapping("/approve")
    public ResponseEntity<Invoice> approveInvoice(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {

        String performedBy = body != null ? body.get("performedBy") : null;
        String comments = body != null ? body.get("comments") : null;

        return ResponseEntity.ok(
                approvalService.approveInvoice(id, performedBy, comments)
        );
    }

    @PostMapping("/reject")
    public ResponseEntity<Invoice> rejectInvoice(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {

        String performedBy = body != null ? body.get("performedBy") : null;
        String comments = body != null ? body.get("comments") : null;

        return ResponseEntity.ok(
                approvalService.rejectInvoice(id, performedBy, comments)
        );
    }

    @PostMapping("/review")
    public ResponseEntity<Invoice> saveReview(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {

        String performedBy = body != null ? body.get("performedBy") : null;
        String comments = body != null ? body.get("comments") : null;

        return ResponseEntity.ok(
                approvalService.saveReview(id, performedBy, comments)
        );
    }
}
