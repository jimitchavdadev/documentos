import os
from contextlib import asynccontextmanager
from typing import Optional
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import desc
from sqlalchemy.orm import Session

from .db import BusinessDocument, DocumentAudit, SessionLocal, get_db, init_db
from .extractor import extract_document_fields


def _seed_if_empty(db: Session) -> None:
    if db.query(BusinessDocument).count() > 0:
        return
    db.add_all(
        [
            BusinessDocument(
                doc_code="INV-2026-001",
                doc_type="INVOICE",
                version=1,
                vendor_or_party="Nordic Cloud Hosting",
                total_amount=1450.00,
                confidence=0.96,
                retention_years=7,
                status="VERIFIED",
                raw_text="Vendor: Nordic Cloud Hosting\nTotal: $1450.00",
            ),
            BusinessDocument(
                doc_code="CTR-2026-014",
                doc_type="CONTRACT",
                version=1,
                vendor_or_party="Apex Logistics LLC",
                total_amount=24000.00,
                confidence=0.78,
                retention_years=10,
                status="REVIEW_REQUIRED",
                raw_text="Party: Apex Logistics LLC\nAnnual Retainer: $24000.00",
            ),
        ]
    )
    db.add(DocumentAudit(doc_code="INV-2026-001", action="INGESTED_AND_VERIFIED", actor="ocr-pipeline"))
    db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        _seed_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(title="DocumentOS API", version="1.0.0", lifespan=lifespan)
cors_origins = os.getenv("CORS_ORIGINS", "http://127.0.0.1:13405,http://localhost:13405").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DocumentIngest(BaseModel):
    doc_code: str = Field(..., min_length=3, max_length=64)
    doc_type: str = Field(default="INVOICE")
    raw_text: str = Field(..., min_length=5)

    @field_validator("doc_type")
    @classmethod
    def validate_doc_type(cls, v: str) -> str:
        normalized = v.strip().upper()
        if normalized not in {"INVOICE", "CONTRACT", "RECEIPT"}:
            raise ValueError("doc_type must be INVOICE, CONTRACT, or RECEIPT")
        return normalized


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    return {"status": "ok", "service": "documentos-api", "documents": db.query(BusinessDocument).count()}


@app.get("/api/docs/overview")
def overview(q: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(BusinessDocument).order_by(desc(BusinessDocument.created_at))
    if q:
        like = f"%{q}%"
        query = query.filter(
            (BusinessDocument.doc_code.ilike(like))
            | (BusinessDocument.vendor_or_party.ilike(like))
            | (BusinessDocument.raw_text.ilike(like))
        )
    docs = query.limit(40).all()
    audits = db.query(DocumentAudit).order_by(desc(DocumentAudit.created_at)).limit(20).all()
    return {
        "metrics": {
            "total_documents": len(docs),
            "verified": sum(1 for d in docs if d.status == "VERIFIED"),
            "review_required": sum(1 for d in docs if d.status == "REVIEW_REQUIRED"),
        },
        "documents": [
            {
                "id": d.id,
                "doc_code": d.doc_code,
                "doc_type": d.doc_type,
                "version": d.version,
                "vendor_or_party": d.vendor_or_party,
                "total_amount": d.total_amount,
                "confidence": d.confidence,
                "retention_years": d.retention_years,
                "status": d.status,
            }
            for d in docs
        ],
        "audits": [
            {"id": a.id, "doc_code": a.doc_code, "action": a.action, "actor": a.actor}
            for a in audits
        ],
    }


@app.post("/api/docs/ingest")
def ingest_document(payload: DocumentIngest, db: Session = Depends(get_db)):
    existing_count = db.query(BusinessDocument).filter(BusinessDocument.doc_code == payload.doc_code).count()
    extracted = extract_document_fields(payload.raw_text, payload.doc_type)

    doc = BusinessDocument(
        doc_code=payload.doc_code,
        doc_type=payload.doc_type.upper(),
        version=existing_count + 1,
        vendor_or_party=extracted["vendor_or_party"],
        total_amount=extracted["total_amount"],
        confidence=extracted["confidence"],
        retention_years=extracted["retention_years"],
        status=extracted["status"],
        raw_text=payload.raw_text,
    )
    db.add(doc)
    db.add(DocumentAudit(doc_code=payload.doc_code, action=f"INGESTED_V{doc.version}", actor="ocr-pipeline"))
    db.commit()
    db.refresh(doc)
    return {"id": doc.id, "version": doc.version, "status": doc.status, "confidence": doc.confidence}


@app.post("/api/docs/{doc_id}/verify")
def verify_document(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(BusinessDocument).filter(BusinessDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.status == "VERIFIED":
        raise HTTPException(status_code=400, detail="Document is already verified")
    doc.status = "VERIFIED"
    db.add(DocumentAudit(doc_code=doc.doc_code, action="HUMAN_VERIFIED", actor="compliance-reviewer"))
    db.commit()
    return {"verified": True, "id": doc.id, "status": doc.status}
