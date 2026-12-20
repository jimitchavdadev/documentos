from fastapi.testclient import TestClient
from app.extractor import extract_document_fields
from app.main import app


def test_field_extractor_parses_vendor_and_amount():
    res = extract_document_fields("Vendor: Summit Freight\nAmount Due: $892.50", "INVOICE")
    assert res["vendor_or_party"] == "Summit Freight"
    assert res["total_amount"] == 892.50
    assert res["retention_years"] == 7
    assert res["confidence"] >= 0.9


def test_document_versioning_and_verification_api():
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
        v1 = client.post(
            "/api/docs/ingest",
            json={"doc_code": "RCP-900", "doc_type": "RECEIPT", "raw_text": "Vendor: Metro Fuel\nTotal: $64.20"},
        )
        assert v1.status_code == 200
        assert v1.json()["version"] == 1

        v2 = client.post(
            "/api/docs/ingest",
            json={"doc_code": "RCP-900", "doc_type": "RECEIPT", "raw_text": "Total: $64.20"},
        )
        assert v2.status_code == 200
        assert v2.json()["version"] == 2
        doc_id = v2.json()["id"]

        ver = client.post(f"/api/docs/{doc_id}/verify")
        assert ver.status_code == 200
        assert ver.json()["status"] == "VERIFIED"
