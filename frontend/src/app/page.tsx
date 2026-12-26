'use client';

import { useEffect, useState } from 'react';

const API_URL = 'http://127.0.0.1:14405';

interface DocItem {
  id: number;
  doc_code: string;
  doc_type: string;
  version: number;
  vendor_or_party: string;
  total_amount: number;
  confidence: number;
  retention_years: number;
  status: string;
}

interface Overview {
  metrics: { total_documents: number; verified: number; review_required: number };
  documents: DocItem[];
  audits: Array<{ id: number; doc_code: string; action: string; actor: string }>;
}

export default function DocumentOSPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [docCode, setDocCode] = useState('INV-2026-088');
  const [docType, setDocType] = useState('INVOICE');
  const [rawText, setRawText] = useState('Vendor: Pacific Freight\nTotal: $740.50');

  async function refresh(q = search) {
    try {
      const qs = q ? `?q=${encodeURIComponent(q)}` : '';
      const res = await fetch(`${API_URL}/api/docs/overview${qs}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load documents');
    }
  }

  useEffect(() => {
    refresh('');
  }, []);

  async function ingest(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`${API_URL}/api/docs/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc_code: docCode, doc_type: docType, raw_text: rawText }),
      });
      if (res.ok) {
        const body = await res.json();
        setStatusMsg(`Ingested ${docCode} v${body.version} (Confidence ${Math.round(body.confidence * 100)}%).`);
        await refresh();
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.detail ? JSON.stringify(err.detail) : 'Ingest failed');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error');
    }
  }

  async function verifyDoc(id: number) {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`${API_URL}/api/docs/${id}/verify`, { method: 'POST' });
      if (res.ok) {
        setStatusMsg(`Document #${id} verified for retention archive.`);
        await refresh();
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.detail || 'Verification failed');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error');
    }
  }

  return (
    <main style={{ maxWidth: 1200, margin: '0 auto', padding: 16, boxSizing: 'border-box' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, color: '#c084fc', fontSize: 28 }}>DocumentOS</h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8' }}>OCR Field Extraction, Versioning, Retention &amp; Audit History</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search metadata..." style={{ padding: '8px 12px', borderRadius: 8, background: '#1e293b', color: 'white', border: '1px solid #334155', minWidth: 0 }} />
          <button onClick={() => refresh(search)} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#9333ea', color: 'white', fontWeight: 600, cursor: 'pointer' }}>
            Search
          </button>
        </div>
      </header>

      {errorMsg && <div role="alert" style={{ padding: 12, background: '#450a0a', borderLeft: '4px solid #f87171', color: '#fecaca', borderRadius: 6, marginBottom: 16 }}>{errorMsg}</div>}
      {statusMsg && <div style={{ padding: 12, background: '#1e293b', borderLeft: '4px solid #c084fc', borderRadius: 6, marginBottom: 16 }}>{statusMsg}</div>}

      {data && (
        <>
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Indexed Documents</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{data.metrics.total_documents}</div>
            </div>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Verified Records</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#34d399' }}>{data.metrics.verified}</div>
            </div>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Confidence Review Queue</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#fbbf24' }}>{data.metrics.review_required}</div>
            </div>
          </section>

          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 20 }}>
            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937', overflowX: 'auto' }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Extracted Business Records</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #1f2937' }}>
                    <th style={{ padding: 8 }}>Code</th>
                    <th style={{ padding: 8 }}>Party</th>
                    <th style={{ padding: 8 }}>Amount</th>
                    <th style={{ padding: 8 }}>Conf.</th>
                    <th style={{ padding: 8 }}>Retention</th>
                    <th style={{ padding: 8 }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.documents.map((d) => (
                    <tr key={d.id} style={{ borderBottom: '1px solid #1e293b' }}>
                      <td style={{ padding: 8, fontWeight: 700 }}>{d.doc_code} v{d.version}</td>
                      <td style={{ padding: 8 }}>{d.vendor_or_party}</td>
                      <td style={{ padding: 8 }}>${d.total_amount}</td>
                      <td style={{ padding: 8 }}>{Math.round(d.confidence * 100)}%</td>
                      <td style={{ padding: 8 }}>{d.retention_years}y</td>
                      <td style={{ padding: 8 }}>
                        {d.status === 'REVIEW_REQUIRED' ? (
                          <button onClick={() => verifyDoc(d.id)} style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: '#10b981', color: '#052e16', fontWeight: 700, cursor: 'pointer' }}>
                            Verify
                          </button>
                        ) : (
                          <span style={{ color: '#34d399', fontWeight: 600 }}>{d.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>OCR Document Intake</h2>
              <form onSubmit={ingest} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input required minLength={3} value={docCode} onChange={(e) => setDocCode(e.target.value)} placeholder="Document Code" style={{ padding: 8, borderRadius: 6, background: '#1e293b', color: 'white', border: '1px solid #334155' }} />
                <select value={docType} onChange={(e) => setDocType(e.target.value)} style={{ padding: 8, borderRadius: 6, background: '#1e293b', color: 'white', border: '1px solid #334155' }}>
                  <option value="INVOICE">INVOICE</option>
                  <option value="CONTRACT">CONTRACT</option>
                  <option value="RECEIPT">RECEIPT</option>
                </select>
                <textarea required minLength={5} rows={3} value={rawText} onChange={(e) => setRawText(e.target.value)} style={{ padding: 8, borderRadius: 6, background: '#1e293b', color: 'white', border: '1px solid #334155' }} />
                <button type="submit" style={{ padding: 10, borderRadius: 8, border: 'none', background: '#c084fc', color: '#0f172a', fontWeight: 700, cursor: 'pointer' }}>
                  Extract &amp; Index
                </button>
              </form>
            </div>
          </section>

          <section style={{ background: '#111827', padding: 16, borderRadius: 12, border: '1px solid #1f2937' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Audit History</h2>
            {data.audits.map((a) => (
              <div key={a.id} style={{ padding: '6px 0', borderBottom: '1px solid #1e293b', fontSize: 13 }}>
                <strong>{a.doc_code}</strong> — {a.action} <span style={{ color: '#94a3b8' }}>by {a.actor}</span>
              </div>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
