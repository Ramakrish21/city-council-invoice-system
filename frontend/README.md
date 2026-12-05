# AI-Powered Invoice Processing and Verification System for City Council: Adla Ramakrishna Reddy

## The problem, in my words
A city council's accounts department receives hundreds of supplier invoices every week as PDFs and scanned images. Currently, clerks manually read each document and retype vendor details, dates, line items, and totals into the payment system. This manual workflow is slow, introduces data-entry errors, and recently allowed a duplicate invoice to be paid twice.

The council needs a practical, trustworthy web application that uses AI to extract structured invoice data, automatically validates financial math and required fields, catches potential duplicate submissions, and keeps a human clerk in full control of every approval and rejection with a complete audit trail.

---

## Questions I asked (and the answers), and questions I'd still ask

Before rolling this tool into a live municipal finance environment, these are the discovery questions I would ask the city council's accounts team:

1. **Supported Invoice Formats:** What percentage of weekly invoices are digital PDFs vs. scanned images, multi-page documents, or handwritten receipts? Are credit notes processed in the same queue?
2. **Expected Volume:** What is the average and peak weekly invoice volume (e.g., end-of-quarter spikes) to size backend memory, database storage, and AI API quotas?
3. **Required Fields:** Beyond Vendor Name, Invoice Number, Invoice Date, and Invoice Total, are Purchase Order (PO) numbers or Vendor Tax/VAT IDs mandatory for payment?
4. **Duplicate Payment Rules:** Should duplicate detection flag only exact `(Vendor + Invoice Number)` matches, or also catch `(Vendor + Date + Total)` matches in case a blurry scan causes OCR to misread an invoice number?
5. **Confidence Thresholds:** What AI confidence threshold (e.g., 85% vs. 95%) balances clerk review workload against financial accuracy?
6. **Approval Permissions:** Do invoices above a certain value (e.g., £5,000) require two-level approval from a senior finance officer?
7. **Data Retention:** How many years must original invoice documents and approval audit logs be retained for public-sector compliance (e.g., 6–7 years)?
8. **Security & Privacy:** Should staff authenticate via existing council SSO (Microsoft Entra ID / Azure AD)? Are supplier bank details on invoices subject to redaction or encryption-at-rest policies?
9. **Currency & Tax Rules:** Are all suppliers billed in a single local currency (e.g., GBP), or are multi-currency invoices common? What rounding tolerance is acceptable for VAT/tax reconciliation?
10. **Payment System Integration:** Once an invoice is marked `APPROVED`, how should it enter the council's ERP/payment ledger (CSV export, SFTP drop, or REST API webhook)?

---

## Assumptions I made

Where customer answers were not available, I made the following pragmatic assumptions and designed them to be configurable:

* **File Formats & Size:** Supported `PDF`, `JPG`, `JPEG`, and `PNG` up to `10 MB` per upload, validated on both frontend and backend.
* **AI Extraction Engine:** Integrated **ParserBee**'s invoice extraction REST API (`POST /api/v1/extract`) inside an isolated `DocumentIntelligenceService`. Added an explicit local mock mode (`APP_AI_MOCK_MODE=true`) so the app can run and be demonstrated locally without live API credentials.
* **Validation Thresholds:** Configured default AI confidence threshold at `0.85` (85%) and financial rounding tolerance at `0.05` in `application.yml`.
* **Duplicate Detection Strategy:** Implemented three layered checks:
  1. **SHA-256 File Hash:** Catches identical files uploaded twice.
  2. **Normalized Vendor + Invoice Number:** Strips punctuation and suffixes (`Ltd`, `Limited`, `Inc`, `LLC`, `PLC`) so `"Apex Plumbing Ltd."` matches `"APEX PLUMBING"`, without blocking two different suppliers who happen to use the same invoice number.
  3. **Normalized Vendor + Invoice Date + Invoice Total:** Catches duplicates even if OCR misreads the invoice number.
* **Human-in-the-Loop Policy:** AI never auto-approves an invoice. Clean extractions stop at `EXTRACTED` until a human clerk reviews and clicks **Approve**. `DUPLICATE_FLAGGED` invoices are blocked from approval on the backend until explicitly dismissed with a written reason.
* **Authentication Scope:** Skipped login/RBAC for this prototype to keep local evaluation simple, while recording the clerk's name, timestamp, and comments on every edit, approval, rejection, and duplicate decision.

---

## What I built and how to run it

### Features
* **Accounts Payable Dashboard (`/`):** Live KPI cards (total processed, awaiting review, approved, rejected, potential duplicates, requiring attention), Recharts bar and pie charts, recent invoices table, and recent activity log—all queried live from MySQL.
* **Invoice Upload (`/upload`):** Drag-and-drop or browse files with type/size validation, live upload progress bar, processing status, and automatic redirect to the extracted invoice.
* **Side-by-Side Invoice Details (`/invoices/:id`):** Original PDF/image preview on the left; editable vendor, metadata, financial, and line-item fields on the right with `AI Extracted` vs. `Manually Edited` badges, validation warnings, and Approve/Reject actions.
* **Invoice Review Queue (`/review`):** Status filter tabs (`ALL`, `NEEDS_REVIEW`, `DUPLICATE_FLAGGED`, `EXTRACTED`, `APPROVED`, `REJECTED`, `FAILED`), multi-field search (vendor, invoice #, date range, min/max total), pagination, and safe deletion of unapproved records.
* **Duplicate Resolution (`/duplicates`):** Dedicated queue for `DUPLICATE_FLAGGED` invoices showing the detection reason, links to view both the flagged and original invoice, **Confirm Duplicate (Reject)**, and **Dismiss False Positive** (mandatory reason).
* **Audit History (`/history`):** Chronological trail of every upload, edit, approval, rejection, and duplicate decision.

### Technology Stack
* **Frontend:** React.js, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts
* **Backend:** Java 21 (compatible with 17), Spring Boot 3.x, Maven, Spring Web, Spring Data JPA, Hibernate, Spring Validation
* **Database:** MySQL 8 (`invoice_processing_db`)
* **AI Integration:** ParserBee Invoice Extraction REST API (with explicit local mock mode)

### Architecture
```text
React + Vite + Tailwind CSS (Port 5173)
        |
        | REST API (Axios)
        v
Java Spring Boot Backend (Port 8080)
   |--- DocumentIntelligenceService  --> ParserBee AI REST API (or Local Mock Mode)
   |--- InvoiceValidationService     --> Required fields, confidence, BigDecimal math, dates
   |--- DuplicateDetectionService    --> SHA-256 hash + normalized vendor/number/date/total
   |--- ApprovalService              --> Enforced status transitions & audit logging
   |--- MySQL 8 Database             --> invoices, invoice_items, invoice_documents, approval_history