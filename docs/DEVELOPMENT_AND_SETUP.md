# Development and Setup — DocumentOS: Business Document Intelligence (B05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Environment Variables (`.env.example`)
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `DATABASE_URL`
- `API_PORT`
- `WEB_PORT`

## 2. Setup Instructions (from `README.md`)
# DocumentOS — Business Document Intelligence

DocumentOS (`B05`) ingests invoices, contracts, and receipts, extracts key metadata with confidence scoring, tracks document versions, enforces retention policies, and logs human verification in an immutable audit trail.

## Quick Start

1. Start PostgreSQL:
   ```bash
   cp .env.example .env
   docker compose -f docker-compose.yml -f docker-compose.host.yml up -d
   ```
2. Run FastAPI backend (`http://127.0.0.1:14405`):
   ```bash
   python3 -m venv /tmp/documentos-venv
   /tmp/documentos-venv/bin/pip install -r backend/requirements.txt
   set -a && source .env && set +a
   /tmp/documentos-venv/bin/uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 14405
   ```
3. Build & run Next.js frontend (`http://127.0.0.1:13405`):
   ```bash
   cd frontend && npm install && npm run build && npm start
   ```

