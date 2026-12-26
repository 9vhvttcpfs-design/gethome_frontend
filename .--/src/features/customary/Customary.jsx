import { useEffect, useState, useCallback } from 'react';

// Customary / community-land listings: agent upload fields, staff review panel, public badge.
const API = import.meta.env.VITE_API_URL || 'https://gethome-backend-7ocr.onrender.com';
const card = { backgroundColor: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(10,34,64,0.06)', border: '1.5px solid #e2e8f0', padding: 14, marginBottom: 12 };
const input = { width: '100%', padding: '9px 11px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: '0.88rem', boxSizing: 'border-box' };
const lbl = { display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', margin: '10px 0 4px' };

export const CUSTOMARY_WARNING = 'Government title not independently verified. GetHome has not certified legal ownership. Buyers should obtain independent legal and land registry checks before payment.';

export const CUSTOMARY_MEANING = 'Customary land is land held and handed down under local tradition (by a family, a community or a traditional ruler such as a Baale, Oba or Chief) rather than through a government-issued title such as a Certificate of Occupancy (C of O) or Governor\'s Consent. It can be genuine and widely sold, but it carries more risk, because no government office has confirmed who owns it.';

export function emptyCustomary() {
  return { community: '', authority_name: '', chain_note: '', coordinates: '', seller_id: null, allocation: [], authority: null, survey: null };
}

// Upload one file to the private KYC bucket; returns the stored path.
export async function uploadCustomaryDoc(file, userId, label) {
  const token = localStorage.getItem('gh_token');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('userId', userId || '');
  fd.append('fileName', 'customary_' + label);
  const r = await fetch(API + '/api/upload-kyc', { method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {}, body: fd });
  const j = await r.json().catch(function () { return {}; });
  if (!r.ok || !j.url) throw new Error(j.error || 'Document upload failed');
  return j.url;
}

export function customaryProblems(c) {
  const m = [];
  if (!c.community.trim()) m.push('community name');
  if (!c.authority_name.trim()) m.push('traditional ruler / authority name');
  if (!c.chain_note.trim()) m.push('chain of ownership');
  if (!c.seller_id) m.push("seller's ID");
  if (!c.allocation.length) m.push('allocation / ownership document');
  if (!c.authority) m.push('authority confirmation letter');
  if (!c.survey) m.push('survey plan');
  return m;
}

// Upload the chosen files and build the body the backend expects.
export async function buildCustomaryBody(c, userId) {
  const up = function (f, l) { return uploadCustomaryDoc(f, userId, l); };
  const [seller_id_path, authority_path, survey_path] = await Promise.all([up(c.seller_id, 'seller_id'), up(c.authority, 'authority'), up(c.survey, 'survey')]);
  const allocation_paths = await Promise.all(c.allocation.map(function (f, i) { return up(f, 'allocation' + i); }));
  return { community: c.community.trim(), authority_name: c.authority_name.trim(), chain_note: c.chain_note.trim(), coordinates: c.coordinates.trim(), seller_id_path, authority_path, survey_path, allocation_paths };
}

function FilePick({ label, hint, multiple, value, onChange }) {
  const names = multiple ? (value || []).map(function (f) { return f.name; }) : (value ? [value.name] : []);
  return (
    <div>
      <label style={lbl}>{label}</label>
      <input type="file" multiple={!!multiple} accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={function (e) { const fl = Array.from(e.target.files || []); onChange(multiple ? fl : (fl[0] || null)); }} style={{ fontSize: '0.8rem', maxWidth: '100%' }} />
      <div style={{ fontSize: '0.72rem', color: names.length ? '#16a34a' : '#94a3b8', marginTop: 2 }}>{names.length ? '✓ ' + names.join(', ') : hint}</div>
    </div>
  );
}

// Agent upload form section (shown when ownership is "customary").
export function CustomaryFields({ value, onChange }) {
  const set = function (k, v) { onChange(Object.assign({}, value, { [k]: v })); };
  return (
    <div style={{ background: '#fffbeb', border: '1.5px solid #fcd34d', borderRadius: 12, padding: 14 }}>
      <div style={{ fontWeight: 800, color: '#92400e', fontSize: '0.9rem' }}>Customary / community land</div>
      <div style={{ fontSize: '0.78rem', color: '#78350f', background: '#fef3c7', borderRadius: 8, padding: '8px 10px', margin: '6px 0' }}>
        <b>What does "customary" mean?</b> {CUSTOMARY_MEANING} Choose this only if the land has no government title yet. If it has a C of O, Governor's Consent or registered deed, keep it as Standard.
      </div>
      <div style={{ fontSize: '0.78rem', color: '#92400e', margin: '4px 0 6px' }}>
        A chief's letter alone does not make a property "verified". Your listing is reviewed by GetHome or your GHA before it goes live, and buyers will see it labelled as a Customary claim. All documents are kept private.
      </div>
      <label style={lbl}>Community / village name *</label>
      <input style={input} value={value.community} onChange={function (e) { set('community', e.target.value); }} />
      <label style={lbl}>Traditional ruler / authority name *</label>
      <input style={input} value={value.authority_name} onChange={function (e) { set('authority_name', e.target.value); }} placeholder="e.g. Baale, Oba, Chief, Village Head" />
      <label style={lbl}>Chain of ownership *</label>
      <textarea style={Object.assign({}, input, { minHeight: 70 })} value={value.chain_note} onChange={function (e) { set('chain_note', e.target.value); }}
        placeholder="Who owned it originally, how the seller acquired it, any transfers, and whether the land is free of disputes." />
      <label style={lbl}>GPS coordinates (optional)</label>
      <input style={input} value={value.coordinates} onChange={function (e) { set('coordinates', e.target.value); }} placeholder="e.g. 6.4541, 3.3947" />
      <FilePick label="Seller's ID *" hint="Photo or PDF" value={value.seller_id} onChange={function (f) { set('seller_id', f); }} />
      <FilePick label="Allocation / ownership document(s) *" hint="Allocation letter, receipt, family or community document. You can pick several." multiple value={value.allocation} onChange={function (f) { set('allocation', f); }} />
      <FilePick label="Authority confirmation letter *" hint="Signed letter from the chief, council or community head" value={value.authority} onChange={function (f) { set('authority', f); }} />
      <FilePick label="Survey plan *" hint="Registered surveyor's plan" value={value.survey} onChange={function (f) { set('survey', f); }} />
    </div>
  );
}

// Public listing label.
export function CustomaryBadge({ small }) {
  return <span title="Customary land: held under local or community tradition, with no government title confirmed. Tap the listing for details." style={{ display: 'inline-block', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: 999, padding: small ? '2px 8px' : '4px 12px', fontSize: small ? '0.68rem' : '0.78rem', fontWeight: 800 }}>Customary claim</span>;
}

// Public modal info: documents on file + warning.
export function CustomaryNotice({ summary }) {
  const s = summary || {};
  const rows = [
    ['Allocation / ownership documents', s.has_allocation_docs],
    ['Traditional authority confirmation', s.has_authority_confirmation],
    ['Survey plan', s.has_survey_plan],
    ['Chain of ownership described', s.has_ownership_chain],
    ['Independent legal search by reviewer', s.legal_search_done],
  ];
  return (
    <div style={{ background: '#fffbeb', border: '1.5px solid #fcd34d', borderRadius: 12, padding: 14, margin: '12px 0' }}>
      <div style={{ marginBottom: 6 }}><CustomaryBadge /></div>
      <div style={{ fontSize: '0.82rem', color: '#78350f', marginBottom: 8 }}><b>What is a customary claim?</b> {CUSTOMARY_MEANING}</div>
      {(s.community || s.authority_name) && <div style={{ fontSize: '0.85rem', color: '#78350f', marginBottom: 6 }}>{[s.community, s.authority_name && ('Authority: ' + s.authority_name)].filter(Boolean).join(' · ')}</div>}
      <div style={{ fontSize: '0.84rem', color: '#78350f' }}>
        {rows.map(function (r) { return <div key={r[0]}>{r[1] ? '✅' : '➖'} {r[0]}</div>; })}
      </div>
      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b45309', marginTop: 8 }}>{CUSTOMARY_WARNING}</div>
    </div>
  );
}

// Staff review panel. role: 'admin' | 'gha'.
export function CustomaryReview({ role, token }) {
  const base = role === 'admin' ? '/api/admin/customary-listings' : '/api/gha/customary-listings';
  const [status, setStatus] = useState('pending');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(null);
  const [forms, setForms] = useState({});
  const call = useCallback(function (path, method, body) {
    return fetch(API + path, { method: method || 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; }); });
  }, [token]);
  const load = useCallback(function () {
    setErr('');
    call(base + '?status=' + status).then(function (j) { setList(j.listings || []); }).catch(function (e) { setErr(e.message); setList([]); });
  }, [call, base, status]);
  useEffect(function () { load(); }, [load]);
  const fset = function (id, k, v) { setForms(function (f) { return Object.assign({}, f, { [id]: Object.assign({}, f[id], { [k]: v }) }); }); };
  const decide = function (id, decision) {
    const f = forms[id] || {};
    setBusy(id); setErr('');
    call(base + '/' + id + '/review', 'POST', { decision, note: f.note || '', legal_search_done: !!f.legal }).then(load).catch(function (e) { setErr(e.message); }).then(function () { setBusy(null); });
  };
  const link = function (u, t) { return u ? <a key={u} href={u} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginRight: 10, color: '#2563eb', fontWeight: 700, fontSize: '0.82rem' }}>{t}</a> : null; };
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        {['pending', 'approved', 'rejected'].map(function (s) {
          return <button key={s} onClick={function () { setStatus(s); setList(null); }} style={{ padding: '7px 14px', borderRadius: 999, border: '1.5px solid ' + (status === s ? '#0A2240' : '#e2e8f0'), background: status === s ? '#0A2240' : '#fff', color: status === s ? '#fff' : '#475569', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', textTransform: 'capitalize' }}>{s}</button>;
        })}
      </div>
      <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 10 }}>Check the documents, and confirm there is no government acquisition or competing claim before approving. Approved listings appear to buyers as a "Customary claim", never as verified.</div>
      {err && <div style={{ background: '#fef2f2', color: '#b91c1c', padding: 10, borderRadius: 8, marginBottom: 10, fontSize: '0.85rem' }}>{err}</div>}
      {list === null && <div style={{ color: '#64748b' }}>Loading…</div>}
      {list && list.length === 0 && <div style={Object.assign({}, card, { color: '#64748b', textAlign: 'center' })}>No {status} customary listings.</div>}
      {(list || []).map(function (p) {
        const d = p.customary_details || {}; const docs = p.docs || {}; const f = forms[p.id] || {};
        return (
          <div key={p.id} style={card}>
            <div style={{ fontWeight: 800, color: '#0A2240' }}>{p.title}</div>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{p.location} · by {p.agent_name || 'agent'}{p.agent_phone ? ' · ' + p.agent_phone : ''}</div>
            <div style={{ fontSize: '0.84rem', marginTop: 8 }}><b>Community:</b> {d.community}<br /><b>Authority:</b> {d.authority_name}{d.coordinates ? <><br /><b>Coordinates:</b> {d.coordinates}</> : null}<br /><b>Chain of ownership:</b> {d.chain_note}</div>
            <div style={{ marginTop: 8 }}>{link(docs.seller_id, "Seller's ID")}{(docs.allocation || []).map(function (u, i) { return link(u, 'Allocation doc ' + (i + 1)); })}{link(docs.authority, 'Authority letter')}{link(docs.survey, 'Survey plan')}</div>
            {status === 'pending' ? (
              <div style={{ marginTop: 10 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '0.84rem', color: '#334155' }}>
                  <input type="checkbox" checked={!!f.legal} onChange={function (e) { fset(p.id, 'legal', e.target.checked); }} style={{ marginTop: 3 }} />
                  Independent legal search done (no government acquisition or competing claim)
                </label>
                <textarea style={Object.assign({}, input, { marginTop: 8, minHeight: 50 })} placeholder="Note (required when rejecting)" value={f.note || ''} onChange={function (e) { fset(p.id, 'note', e.target.value); }} />
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button disabled={busy === p.id || !f.legal} onClick={function () { decide(p.id, 'approve'); }} style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: f.legal ? '#16a34a' : '#cbd5e1', color: '#fff', fontWeight: 800, cursor: f.legal ? 'pointer' : 'not-allowed' }}>Approve as Customary claim</button>
                  <button disabled={busy === p.id} onClick={function () { decide(p.id, 'reject'); }} style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>Reject</button>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#64748b' }}>Reviewed by {p.customary_reviewed_by_type || 'staff'}{p.customary_review_note ? ' — ' + p.customary_review_note : ''}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
