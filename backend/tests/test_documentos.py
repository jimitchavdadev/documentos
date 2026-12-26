import uuid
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
    code = f"RCP-{uuid.uuid4().hex[:8].upper()}"
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
        v1 = client.post(
            "/api/docs/ingest",
            json={"doc_code": code, "doc_type": "RECEIPT", "raw_text": "Vendor: Metro Fuel\nTotal: $64.20"},
        )
        assert v1.status_code == 200
        assert v1.json()["version"] == 1

        v2 = client.post(
            "/api/docs/ingest",
            json={"doc_code": code, "doc_type": "RECEIPT", "raw_text": "Total: $64.20"},
        )
        assert v2.status_code == 200
        assert v2.json()["version"] == 2
        doc_id = v2.json()["id"]

        ver = client.post(f"/api/docs/{doc_id}/verify")
        assert ver.status_code == 200
        assert ver.json()["status"] == "VERIFIED"

        # Double verify -> 400, missing -> 404, invalid doc_type -> 422
        assert client.post(f"/api/docs/{doc_id}/verify").status_code == 400
        assert client.post("/api/docs/999999/verify").status_code == 404
        assert client.post("/api/docs/ingest", json={"doc_code": "BAD-1", "doc_type": "UNKNOWN", "raw_text": "hello world"}).status_code == 422

        # Search query filters results
        ov = client.get(f"/api/docs/overview?q={code}")
        assert ov.status_code == 200
        assert len(ov.json()["documents"]) == 2
        assert all(d["doc_code"] == code for d in ov.json()["documents"])
