# Verification Log

## 1. Overview

This document records the testing and verification activities performed for the City Council Invoice Processing System.

The application was tested locally using Postman, Spring Boot, MySQL, and ParserBee AI.

The main objective was to verify invoice upload, AI-based data extraction, backend processing, database integration, validation, and duplicate detection.

## 2. Testing Environment

| Component | Technology |
|---|---|
| Programming Language | Java 21 |
| Backend Framework | Spring Boot |
| Frontend | React + Vite |
| Database | MySQL 8 |
| AI Invoice Extraction | ParserBee AI |
| API Testing | Postman |
| Build Tool | Maven |
| Development Environment | Visual Studio Code |

## 3. Verified Test Cases

### Test Case 1: Invoice PDF Upload

- **Objective:** Verify that the backend accepts an invoice PDF.
- **Tool:** Postman
- **Endpoint:** `POST /api/invoices/upload`
- **Status:** Passed

**Screenshot:**

![Invoice Upload](images/C:\Users\DELL\Downloads\city-council-invoice-system\images\Test -1.png)

### Test Case 2: Invoice PDF Upload

- **Objective:** Verify that the backend accepts an invoice PDF.
- **Tool:** Postman
- **Endpoint:** `POST /api/invoices/upload`
- **Status:** Passed

**Screenshot:**

![Invoice Upload](images/C:\Users\DELL\Downloads\city-council-invoice-system\images\Test --2.png)

### Test Case 3: Invoice PDF Upload

- **Objective:** Verify that the backend accepts an invoice PDF.
- **Tool:** Postman
- **Endpoint:** `POST /api/invoices/upload`
- **Status:** Passed

**Screenshot:**

![Invoice Upload](images/C:\Users\DELL\Downloads\city-council-invoice-system\images\Test - 3.png)

### Test Case 4: Invoice Upload

- **Objective:** Verify that the backend accepts an invoice PDF.
- **Tool:** Postman
- **Endpoint:** `POST /api/invoices/upload`
- **Status:** Passed

**Screenshot:**

![Invoice Upload](images/C:\Users\DELL\Downloads\city-council-invoice-system\images\Test - 4.png)

## 4. Additional Test Cases to Perform

The following scenarios should be tested and their actual results recorded.

| Test Case | Description | Status |
|---|---|---|
| Standard Invoice | Upload a normal supplier invoice PDF | Pending |
| Scanned Invoice | Upload a scanned or low-quality invoice | Pending |
| Missing Fields | Upload an invoice with missing information | Pending |
| Inconsistent Totals | Verify handling of incorrect subtotal, tax, or total values | Pending |
| Duplicate Invoice | Upload the same invoice more than once | Pending |
| Invalid File | Upload an unsupported file type | Pending |

## 5. Observations and Limitations

- ParserBee successfully returned extracted invoice information in the observed API response.
- Date values were returned in `MM/dd/yyyy` format and required additional date parsing support in the backend.
- The ParserBee response used camelCase field names such as `lineItems`, `totalPrice`, and `itemCode`.
- The backend response mapping required support for these field names.
- The returned amount due was different from the invoice total in the test response. This should be reviewed against the original invoice document.

## 6. Future Verification

Further testing is required to evaluate:

- Extraction accuracy across different invoice formats.
- Handling of missing or incorrectly extracted fields.
- Duplicate invoice detection.
- Invoice total and tax validation.
- Error handling for invalid uploads.
- Frontend and backend integration.
- Invoice review and approval workflows.

## 7. Conclusion

The initial local verification confirmed successful PDF upload processing, ParserBee API communication, invoice extraction response, and MySQL connectivity.

Additional test cases are required to establish the reliability and accuracy of the complete invoice processing workflow.