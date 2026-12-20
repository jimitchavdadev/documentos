import os
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://documentos:documentos_dev_password@127.0.0.1:15805/documentos",
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class BusinessDocument(Base):
    __tablename__ = "business_documents"

    id = Column(Integer, primary_key=True, index=True)
    doc_code = Column(String(64), nullable=False, index=True)
    doc_type = Column(String(32), nullable=False)  # INVOICE | CONTRACT | RECEIPT
    version = Column(Integer, nullable=False, default=1)
    vendor_or_party = Column(String(120), nullable=False)
    total_amount = Column(Float, nullable=False, default=0.0)
    confidence = Column(Float, nullable=False, default=0.90)
    retention_years = Column(Integer, nullable=False, default=7)
    status = Column(String(32), nullable=False, default="REVIEW_REQUIRED")  # REVIEW_REQUIRED | VERIFIED
    raw_text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class DocumentAudit(Base):
    __tablename__ = "document_audits"

    id = Column(Integer, primary_key=True, index=True)
    doc_code = Column(String(64), nullable=False)
    action = Column(String(64), nullable=False)
    actor = Column(String(64), nullable=False, default="doc-analyst")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
