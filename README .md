# City Council Invoice Processing System: Adla Ramakrishna Reddy

## The problem, in my words

A city council's accounts team receives hundreds of supplier invoices every week in PDF and scanned formats. Manually entering invoice information into the payment system is time-consuming and can lead to data-entry errors and duplicate payments.

I developed a full-stack web application that uses ParserBee AI to extract structured information from supplier invoices, including vendor details, invoice numbers, invoice dates, due dates, line items, tax, and totals.

The extracted information is presented to the accounts clerk for review. The system also performs backend validation and duplicate detection to help identify invoices that may require additional attention.

The main objective is to reduce manual data entry, improve invoice processing accuracy, and support safer invoice approval. AI is used for data extraction, while final approval remains under human control.

## Questions I asked (and the answers), and questions I'd still ask

I did not have direct access to the city council's accounts team during development. Therefore, I identified the following questions and made assumptions based on the challenge requirements.

| Question I would ask the council | Assumption or decision made |
|---|---|
| What invoice formats do suppliers submit? | PDF invoices, including scanned documents, are the primary input format. |
| Which invoice fields are mandatory? | Vendor name, invoice number, invoice date, due date, line items, subtotal, tax, and total amount are important fields. |
| How should duplicate invoices be detected? | The system checks invoice details and document information to identify potential duplicates. |
| Should AI approve invoices automatically? | No. AI extracts information, but the clerk is responsible for the final approval decision. |
| What should happen when extracted data is missing or incorrect? | The invoice should be reviewed and corrected by the clerk. |
| How should purchase orders be verified? | Purchase order verification should be connected to the council's existing records when available. |
| Which payment system does the council use? | Integration with the existing payment system is outside the current implementation. |
| Who should be allowed to review and approve invoices? | Access should be restricted to authorized accounts staff. |
| What are the document retention requirements? | The council's retention and audit policies need to be confirmed before production deployment. |

## Assumptions I made

- The application is intended for accounts clerks who process supplier invoices.
- PDF is the primary invoice input format.
- AI extraction can make mistakes, so extracted data must be verified.
- Backend validation rules are required to identify inconsistent invoice information.
- Potential duplicates should be flagged for review instead of automatically being treated as fraudulent.
- Human approval is required before an invoice is considered approved.
- Sample invoices can be used for development and verification.
- The council's payment system, security requirements, and document retention policy are not available during development and require further clarification.

## What I built and how to run it

### Overview

The City Council Invoice Processing System is a full-stack web application that automates invoice data extraction and supports the invoice review workflow.

### Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Java 21, Spring Boot |
| Database | MySQL 8 |
| AI invoice extraction | ParserBee |
| API testing | Postman |
| Version control | Git and GitHub |

### Key Features

- Upload supplier invoice PDFs.
- Extract structured invoice information using ParserBee AI.
- Display vendor information, invoice details, dates, line items, and totals.
- Review and edit extracted invoice data.
- Perform invoice validation checks.
- Detect potential duplicate invoices.
- Confirm or dismiss duplicate flags.
- Support invoice review, approval, and rejection workflows.
- Display invoice status and dashboard summaries.
- Store invoice records and line items in MySQL.
- Maintain review and approval history.

### Architecture

```text
                 Accounts Clerk
                      |
                      v
             React + Vite Frontend
                      |
                REST API Requests
                      |
                      v
             Spring Boot Backend
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
     ParserBee AI  Validation   Duplicate
     Extraction     Service    Detection
          |           |           |
          +-----------+-----------+
                      |
                      v
                  MySQL DB
```

## Application Workflow

ParserBee AI extracts invoice information. The backend performs validation and duplicate checks. The accounts clerk reviews the extracted information before making an approval decision.

## Prerequisites

- Java 21
- Node.js and npm
- MySQL 8
- Git
- ParserBee account and API credentials

## 1. Database Setup

Create the database in MySQL:

```sql
CREATE DATABASE IF NOT EXISTS invoice_processing_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

Configure the database connection details in the backend application configuration.

API keys and database passwords should be stored in environment variables and should not be committed to the repository.

## 2. Run the Backend

Open PowerShell from the project root:

```powershell
cd backend\invoice-processing-system
```

Set the database password:

```powershell
$env:DB_PASSWORD = "your_mysql_password"
```

Run the Spring Boot application:

```powershell
.\mvnw.cmd spring-boot:run
```

**Backend URL:**

```text
http://localhost:8080
```

## 3. Run the Frontend

Open another terminal from the project root:

```powershell
cd frontend
npm install
npm run dev
```

**Frontend URL:**

```text
http://localhost:5173
```

## 4. Testing Upload with Postman

**Endpoint:**

```http
POST http://localhost:8080/api/invoices/upload
```

**Request configuration:**

1. Select `Body`.
2. Choose `form-data`.
3. Set the key to `file`.
4. Select `File` as the key type.
5. Choose a supplier invoice PDF.

The backend receives the uploaded document, processes it through the invoice extraction workflow, and returns the extracted invoice information.

## How I Checked It Works

I tested the invoice upload workflow locally using Postman and MySQL.

I verified that the application accepts PDF uploads and processes invoice information through the backend workflow. ParserBee AI integration was configured and tested for invoice extraction.

I also developed and tested the invoice review, validation, duplicate detection, and approval-related workflows.

For verification, I compare the extracted information with the original invoice document, including invoice number, vendor name, dates, line items, subtotal, tax, and total amount.

The detailed test cases, extraction errors, and verification results are documented separately in `VERIFICATION_LOG.md`.

The verification set should include at least five invoices, covering standard invoices, scanned or low-quality invoices, missing fields, inconsistent totals, and potential duplicates.

## How I Used AI Tools

I used AI coding assistance during the development process to:

- Understand the challenge requirements and plan the application architecture.
- Learn and implement Spring Boot REST API concepts.
- Review Java backend services, DTOs, and entity relationships.
- Review React components and frontend workflows.
- Troubleshoot API upload and database issues.
- Improve invoice validation and duplicate detection logic.
- Prepare project documentation.

ParserBee AI was integrated into the application for invoice data extraction.

I reviewed and adapted AI-generated suggestions to fit the application and tested the implemented functionality using Postman and MySQL.

AI is used as an extraction and development assistant. The invoice approval process remains under human control.

## What I'd Do Next With More Time

- Test invoice extraction with a larger collection of real-world invoices.
- Improve extraction accuracy for low-quality scanned documents.
- Add field-level confidence indicators to help clerks identify uncertain values.
- Add automated unit and integration tests.
- Implement authentication and role-based access control.
- Integrate purchase order verification with council records.
- Improve secure document storage and retention.
- Deploy the application using free hosting where feasible.
- Integrate the application with the council's existing payment system.
- Add additional audit and reporting features.