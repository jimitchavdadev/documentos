# DocumentOS (`B05`) — Business Document Intelligence

DocumentOS ingests business invoices, contracts, and receipts, extracts counterparty and monetary fields with confidence scoring, tracks document versions, assigns retention policies, and logs human verification in an immutable audit trail.

---

## Table of Contents

1. [Problem & Value Proposition](#problem--value-proposition)
2. [Key Capabilities](#key-capabilities)
3. [Application Screenshots](#application-screenshots)
4. [Technology Stack](#technology-stack)
5. [System Architecture](#system-architecture)
6. [Database & Data Model](#database--data-model)
7. [API Overview](#api-overview)
8. [Local Setup & Running](#local-setup--running)
9. [Automated Tests & Verification](#automated-tests--verification)
10. [Limitations & Roadmap](#limitations--roadmap)
11. [Documentation Index](#documentation-index)

---

## Problem & Value Proposition

Unstructured invoices and contracts require manual review, version tracking, and retention classification. DocumentOS automates field extraction, routes low-confidence documents (`< 90%`) to a human verification queue, and records every ingest and verification action.

## Key Capabilities

- **Field Extraction & Confidence Scoring (`extractor.py`)**: Extracts counterparty name and dollar total, computes confidence (`0.95` / `0.76` / `0.52`), and assigns retention policies (`INVOICE: 7y`, `CONTRACT: 10y`, `RECEIPT: 5y`).
- **Document Versioning**: Automatically increments `version` when re-ingesting an existing `doc_code`.
- **Human Verification & Audit Trail**: Transitions `REVIEW_REQUIRED -> VERIFIED` with `404`/`400` guards and logs `DocumentAudit` entries displayed in the UI.
- **Metadata Search**: Case-insensitive filtering across `doc_code`, `vendor_or_party`, and `raw_text`.

## Application Screenshots

| Screenshot | Screen / Workflow | Verified By |
|---|---|---|
| `documents-dashboard.png` | Extracted Records, OCR Intake Form, Search & Audit History | `documentos.spec.ts` |
| `mobile-documents.png` | Mobile Responsive Layout (`390x844`, zero overflow) | `documentos.spec.ts` |

![DocumentOS Dashboard](docs/assets/screenshots/documents-dashboard.png)
![DocumentOS Mobile Dashboard](docs/assets/screenshots/mobile-documents.png)

## Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Playwright
- **Backend**: FastAPI, SQLAlchemy 2.0, Pydantic v2
- **Database**: PostgreSQL 16 (`psycopg`)

## System Architecture

```mermaid
flowchart LR
    UI["Next.js 15 Console (13405)"] -->|HTTP / JSON| API["FastAPI API (14405)"]
    API -->|Regex Extractor| Ext["extractor.py"]
    API -->|SQLAlchemy 2.0| PG[("PostgreSQL 16 (15805)")]
```

## Database & Data Model

Defined in [db.py](backend/app/db.py):
- `business_documents`: `doc_code`, `doc_type`, `version`, `vendor_or_party`, `total_amount`, `confidence`, `retention_years`, `status`, `raw_text`, `created_at`.
- `document_audits`: `doc_code`, `action`, `actor`, `created_at`.

## API Overview

- `GET /api/health` — Document count probe
- `GET /api/docs/overview?q=...` — Metrics, up to 40 matching documents, and 20 recent audit entries
- `POST /api/docs/ingest` — Validate `doc_type` (`INVOICE | CONTRACT | RECEIPT`), extract fields, increment version
- `POST /api/docs/{doc_id}/verify` — Verify document (`404` missing, `400` already verified)

## Local Setup & Running

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d --wait

set -a && source .env && set +a
python3 -m venv .venv && .venv/bin/pip install -r backend/requirements.txt
.venv/bin/uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 14405

# Separate terminal:
cd frontend
npm install && npm run build && npm start   # http://127.0.0.1:13405
```

## Automated Tests & Verification

```bash
cd backend && PYTHONPATH=. ../.venv/bin/pytest -v
cd frontend && npm run build && npx playwright test --reporter=list
```

- **Backend Pytest (`test_documentos.py`)**: `2/2 passed`
- **Next.js Production Build**: Passed (`next build`)
- **Playwright E2E (`documentos.spec.ts`)**: `1/1 passed` (low-confidence ingest, verification, audit history, search filter, reload persistence, mobile `390x844` check)

## Limitations & Roadmap

- **Text-Based Extraction**: Currently parses text payloads (`raw_text`); binary PDF/image upload and Tesseract/Vision OCR are planned.
- **No Authentication / RBAC**: Endpoints are unauthenticated for local demonstration.

## Documentation Index

- [Audit Report](docs/AUDIT_REPORT.md) | [Feature Matrix](docs/FEATURE_VERIFICATION_MATRIX.md) | [Defect Register](docs/DEFECT_REGISTER.md) | [Security Audit](docs/SECURITY_AUDIT.md) | [Final Quality Report](docs/FINAL_QUALITY_REPORT.md)

## Contribution Guidelines

Branch from `dev`, verify `pytest` and `playwright test` pass, and keep source files `<= 200` lines.

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
