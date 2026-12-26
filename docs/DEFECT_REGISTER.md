# Defect Register — DocumentOS (`B05`)

| ID | Priority | Description | Remediation | Final Status |
|---|---|---|---|---|
| DOS-001 | P1 | `verify_document` returned `200 OK {verified:false}` on missing ID and allowed double verification | Updated to return `404` on missing ID and `400` if already `VERIFIED` | **Fixed** |
| DOS-002 | P2 | `DocumentIngest` accepted arbitrary `doc_type` and `CORSMiddleware` allowed `['*']` | Added `field_validator` for `INVOICE|CONTRACT|RECEIPT` and env-driven `CORS_ORIGINS` | **Fixed** |
| DOS-003 | P2 | `page.tsx` never rendered `data.audits` and swallowed API errors | Added Audit History section, `errorMsg` alert, and responsive grid | **Fixed** |
| DOS-004 | P1 | No authentication/RBAC and text-only extraction (no binary PDF/image OCR) | Documented in `SECURITY_AUDIT.md` and `FEATURE_VERIFICATION_MATRIX.md` | **Open (Out of MVP Scope)** |
