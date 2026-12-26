import { useEffect, useState, useCallback } from 'react';

// Admin: see every customer lead and hand it to an SA or GHA. Uses /api/growth/leads (admin sees all).
const API = import.meta.env.VITE_API_URL || 'https://gethome-backend-7ocr.onrender.com';
const card = { backgroundColor: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(10,34,64,0.06)', border: '1.5px solid #e2e8f0', padding: 14, marginBottom: 10 };
const input = { padding: '8px 10px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: '0.85rem', boxSizing: 'border-box' };

function call(token, path, method, body) {
  return fetch(API + path, {
    method: method || 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: body ? JSON.stringify(body) : undefined,
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; });
  });
}
function summary(r) {
  if (!r) return '';
  return [r.purpose, r.property_type, r.bedrooms ? r.bedrooms + ' bed' : null, r.preferred_location || r.location || r.city,
    r.budget_max ? 'up to ₦' + Number(r.budget_max).toLocaleString() : null].filter(Boolean).join(' · ');
}

export default function AdminLeads({ token }) {
  const [leads, setLeads] = useState([]);
  const [sas, setSas] = useState([]);
  const [ghas, setGhas] = useState([]);
  const [owner, setOwner] = useState('unassigned');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(function () {
    setLoading(true);
    call(token, '/api/growth/leads?limit=200' + (owner === 'unassigned' ? '&owner=unassigned' : '') + (q.trim() ? '&q=' + encodeURIComponent(q.trim()) : ''))
      .then(function (j) { setLeads(j.leads || []); setMsg(''); })
      .catch(function (e) { setMsg('Error: ' + e.message); })
      .then(function () { setLoading(false); });
  }, [token, owner, q]);
  useEffect(load, [load]);
  useEffect(function () {
    call(token, '/api/admin/all-sas').then(function (j) { setSas(Array.isArray(j) ? j : (j.sas || [])); }).catch(function () {});
    call(token, '/api/admin/all-ghas').then(function (j) { setGhas(Array.isArray(j) ? j : (j.ghas || [])); }).catch(function () {});
  }, [token]);

  const nameOf = function (type, id) {
    const list = type === 'SA' ? sas : ghas;
    const f = list.find(function (x) { return x.id === id; });
    return f ? (f.full_name || '') + ' (' + (f.sa_code || f.gha_code || type) + ')' : null;
  };
  function assign(lead, value) {
    let body;
    if (!value) body = { owner_type: null, owner_id: null };
    else { const parts = value.split(':'); body = { owner_type: parts[0], owner_id: parts[1] }; }
    call(token, '/api/growth/leads/' + lead.id, 'PATCH', body)
      .then(function () {
        setMsg('Lead assigned.');
        setLeads(function (prev) { return owner === 'unassigned' && value ? prev.filter(function (l) { return l.id !== lead.id; }) : prev.map(function (l) { return l.id === lead.id ? Object.assign({}, l, body) : l; }); });
      })
      .catch(function (e) { setMsg('Error: ' + e.message); });
  }

  return (
    <div>
      <h2 style={{ color: '#0a2240', fontSize: '1.1rem', fontWeight: 800, margin: '0 0 4px' }}>Customer Leads</h2>
      <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: '0.8rem' }}>Hand a lead to the SA or GHA who should follow it up. They are notified in their Leads tab.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <select value={owner} onChange={function (e) { setOwner(e.target.value); }} style={input}>
          <option value="unassigned">Unassigned only</option>
          <option value="all">All leads</option>
        </select>
        <input style={Object.assign({}, input, { flex: 1, minWidth: 160 })} placeholder="Search name, phone or email" value={q} onChange={function (e) { setQ(e.target.value); }} />
      </div>
      {msg && <p style={{ margin: '0 0 10px', fontSize: '0.82rem', fontWeight: 600, color: msg.startsWith('Error') ? '#b91c1c' : '#166534' }}>{msg}</p>}
      {loading && <p style={{ color: '#94a3b8' }}>Loading…</p>}
      {!loading && !leads.length && <div style={Object.assign({}, card, { color: '#64748b' })}>{owner === 'unassigned' ? 'Every lead has an owner.' : 'No leads yet.'}</div>}
      {leads.map(function (l) {
        const cur = l.owner_id ? (l.owner_type + ':' + l.owner_id) : '';
        const city = l.requirements && (l.requirements.city || l.requirements.preferred_location || l.requirements.state);
        return (
          <div key={l.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, color: '#0a2240' }}>{l.name || 'Unnamed lead'} <span style={{ fontWeight: 600, color: '#64748b', fontSize: '0.74rem' }}>· {l.segment} · {l.source}{city ? ' · ' + city : ''}</span></div>
                <div style={{ fontSize: '0.82rem', color: '#334155', marginTop: 2 }}>{summary(l.requirements) || 'No requirements captured'}</div>
                <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                  {l.phone && <a href={'https://wa.me/' + l.phone} target="_blank" rel="noreferrer" style={{ color: '#27ae60', marginRight: 10 }}>{l.phone}</a>}
                  {l.email && <span style={{ color: '#475569' }}>{l.email}</span>}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 2 }}>{new Date(l.created_at).toLocaleString()} · {l.status}{l.owner_id ? ' · with ' + (nameOf(l.owner_type, l.owner_id) || l.owner_type) : ''}</div>
              </div>
              <select value={cur} onChange={function (e) { assign(l, e.target.value); }} style={Object.assign({}, input, { minWidth: 220, alignSelf: 'flex-start' })}>
                <option value="">Unassigned</option>
                <optgroup label="Service Agents">
                  {sas.filter(function (s) { return s.status !== 'inactive'; }).map(function (s) { return <option key={s.id} value={'SA:' + s.id}>{s.full_name} ({s.sa_code}){s.location ? ' · ' + s.location : ''}</option>; })}
                </optgroup>
                <optgroup label="GHAs">
                  {ghas.filter(function (g) { return g.status !== 'inactive'; }).map(function (g) { return <option key={g.id} value={'GHA:' + g.id}>{g.full_name} ({g.gha_code}){g.location ? ' · ' + g.location : ''}</option>; })}
                </optgroup>
              </select>
            </div>
          </div>
        );
      })}
    </div>
  );
}
