import re


RETENTION_POLICY_YEARS = {
    "INVOICE": 7,
    "CONTRACT": 10,
    "RECEIPT": 5,
}


def extract_document_fields(raw_text: str, doc_type: str = "INVOICE") -> dict:
    amount_match = re.search(r"\$\s*([0-9]+(?:\.[0-9]{1,2})?)", raw_text)
    party_match = re.search(r"(?:Vendor|From|Party|Supplier)\s*:\s*([A-Za-z0-9 &.,-]+)", raw_text, re.IGNORECASE)

    total_amount = float(amount_match.group(1)) if amount_match else 0.0
    vendor = party_match.group(1).strip() if party_match else "Unparsed Counterparty"

    hits = int(bool(amount_match)) + int(bool(party_match))
    confidence = 0.95 if hits == 2 else (0.76 if hits == 1 else 0.52)
    retention_years = RETENTION_POLICY_YEARS.get(doc_type.upper(), 7)

    return {
        "vendor_or_party": vendor,
        "total_amount": total_amount,
        "confidence": confidence,
        "retention_years": retention_years,
        "status": "VERIFIED" if confidence >= 0.9 else "REVIEW_REQUIRED",
    }
