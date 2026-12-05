
package com.citycouncil.invoice_processing_system.controller;

import com.citycouncil.invoice_processing_system.entity.Invoice;
import com.citycouncil.invoice_processing_system.service.ApprovalService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/duplicates")
@CrossOrigin(origins = "${app.frontend-url:http://localhost:5173}")
public class DuplicateController {

    private final ApprovalService approvalService;

    public DuplicateController(ApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    @GetMapping
    public ResponseEntity<List<Invoice>> getDuplicates() {
        return ResponseEntity.ok(
                approvalService.getPotentialDuplicates()
        );
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<Invoice> confirmDuplicate(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {

        String performedBy = body != null ? body.get("performedBy") : null;
        String comments = body != null ? body.get("comments") : null;

        return ResponseEntity.ok(
                approvalService.confirmDuplicate(id, performedBy, comments)
        );
    }

    @PostMapping("/{id}/dismiss")
    public ResponseEntity<Invoice> dismissDuplicate(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {

        String performedBy = body != null ? body.get("performedBy") : null;
        String comments = body != null ? body.get("comments") : null;

        return ResponseEntity.ok(
                approvalService.dismissDuplicate(id, performedBy, comments)
        );
    }
}
