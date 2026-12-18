import { useState, useEffect } from 'react';
import { S, DARK, GREEN, GOLD, NAVY, CAT, STATUS, API, STYLE_TAG, naira, fmtDate, fmtDay, api, idApi, useLoad, Msg, Badge, Field, Stat, Tabs } from './shared';

// Admin > GetHome Services Management. The server checks admin rights on every call.
const A = function (path, method, body) { return api('/admin' + path, method, body); };

export default function AdminServices() {
  const [tab, setTab] = useState('overview');
  const [open, setOpen] = useState(null);       // { type: 'provider'|'booking', id }
  return (
    <div className="gs" style={{ fontFamily: 'inherit' }}>
      <style>{STYLE_TAG}</style>
      <h2 style={S.h2}>GetHome Services Management</h2>
      <Tabs active={open ? '' : tab} onChange={function (t) { setOpen(null); setTab(t); }} tabs={[['overview', 'Overview'], ['providers', 'Providers'], ['bookings', 'Bookings'], ['disputes', 'Disputes'], ['safety', 'Safety reports'], ['finance', 'Financials'], ['config', 'Configuration'], ['alerts', 'Alerts & audit']]} />
      {open && open.type === 'provider' && <ProviderDetail id={open.id} onBack={function () { setOpen(null); }} />}
      {open && open.type === 'booking' && <BookingDetail id={open.id} onBack={function () { setOpen(null); }} />}
      {!open && tab === 'overview' && <Overview go={setTab} />}
      {!open && tab === 'providers' && <Providers onOpen={function (id) { setOpen({ type: 'provider', id: id }); }} />}
      {!open && tab === 'bookings' && <Bookings onOpen={function (id) { setOpen({ type: 'booking', id: id }); }} />}
      {!open && tab === 'disputes' && <Disputes onOpen={function (id) { setOpen({ type: 'booking', id: id }); }} />}
      {!open && tab === 'safety' && <SafetyReports onOpen={function (id) { setOpen({ type: 'booking', id: id }); }} />}
      {!open && tab === 'finance' && <Finance />}
      {!open && tab === 'config' && <Config />}
      {!open && tab === 'alerts' && <Alerts />}
    </div>
  );
}

function Overview({ go }) {
  const { data: o, error } = useLoad(function () { return A('/overview'); }, []);
  if (error) return <Msg m={{ err: true, text: error }} />;
  if (!o) return <p style={S.muted}>Loading…</p>;
  const attention = [['pending_providers', 'providers awaiting review', 'providers'], ['open_disputes', 'open disputes', 'disputes'], ['payout_requests', 'payout requests', 'finance'], ['refunds_needing_attention', 'refunds needing attention', 'finance']].filter(function (x) { return o[x[0]] > 0; });
  return (
    <div>
      {attention.length > 0 && <div style={{ ...S.card, borderColor: GOLD, background: '#fffdf5' }}><strong>Needs your attention:</strong> {attention.map(function (x) { return <button key={x[0]} style={{ ...S.btnGhost, margin: '4px 6px 0 0' }} onClick={function () { go(x[2]); }}>{o[x[0]]} {x[1]}</button>; })}</div>}
      <div style={S.grid(150)}>
        <Stat label="Total bookings" value={o.total} /><Stat label="Moving" value={o.moving} /><Stat label="Cleaning" value={o.cleaning} /><Stat label="Fumigation" value={o.fumigation} /><Stat label="Interior decor" value={o.interior_decor} /><Stat label="Security" value={o.security_systems} /><Stat label="Solar" value={o.solar} />
        <Stat label="Pending" value={o.pending} /><Stat label="Active jobs" value={o.active} /><Stat label="Completed" value={o.completed} /><Stat label="Cancelled / refunded" value={o.cancelled} /><Stat label="In dispute" value={o.disputed} tone="#dc2626" />
      </div>
      <h3 style={{ ...S.h3, marginTop: 16 }}>Money</h3>
      <div style={S.grid(190)}>
        <Stat label="Total transaction value" value={naira(o.transaction_value)} />
        <Stat label="GetHome commission (earned)" value={naira(o.commission_revenue)} tone={GREEN} />
        <Stat label="Customer service fees" value={naira(o.service_fee_revenue)} tone={GREEN} />
        <Stat label="Commission waiting for job confirmation" value={naira(o.commission_pending)} />
        <Stat label="Paid out to providers" value={naira(o.provider_payouts)} />
        <Stat label="Owed to providers" value={naira(o.provider_owed)} tone="#b45309" />
      </div>
    </div>
  );
}

function Providers({ onOpen }) {
  const [status, setStatus] = useState('');
  const [cat, setCat] = useState('');
  const { data, error } = useLoad(function () { return A('/providers?status=' + status + '&category=' + cat); }, [status, cat]);
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <select style={{ ...S.input, width: 190 }} value={status} onChange={function (e) { setStatus(e.target.value); }}><option value="">All statuses</option>{['pending', 'under_review', 'verified', 'rejected', 'suspended'].map(function (s) { return <option key={s} value={s}>{s.replace('_', ' ')}</option>; })}</select>
        <select style={{ ...S.input, width: 190 }} value={cat} onChange={function (e) { setCat(e.target.value); }}><option value="">All services</option>{Object.keys(CAT).map(function (c) { return <option key={c} value={c}>{CAT[c].name}</option>; })}</select>
      </div>
      {error && <Msg m={{ err: true, text: error }} />}
      {(data || []).map(function (p) {
        return (
          <div key={p.id} style={{ ...S.card, cursor: 'pointer' }} onClick={function () { onOpen(p.id); }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 800, color: NAVY }}>{CAT[p.category_id].icon} {p.business_name || p.full_name} <span style={{ ...S.muted, fontWeight: 500 }}>· {p.base_city || ''}</span></div>
              <span style={{ fontWeight: 800, fontSize: '0.74rem', color: p.status === 'verified' ? '#15803d' : p.status === 'rejected' || p.status === 'suspended' ? '#dc2626' : '#b45309' }}>{p.status.replace('_', ' ').toUpperCase()}{p.is_online ? ' · ONLINE' : ''}</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '4px 0' }}><NameBadge v={p.name_match} />{p.identity_check && p.identity_check.correction_requested && <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#b45309' }}>Correction requested</span>}{p.safety_reports && p.safety_reports.total > 0 && <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fff', background: p.safety_reports.open ? '#dc2626' : '#64748b', borderRadius: 10, padding: '2px 8px' }}>🛡️ {p.safety_reports.total} safety report{p.safety_reports.total > 1 ? 's' : ''}{p.safety_reports.open ? ' (' + p.safety_reports.open + ' open)' : ''}</span>}</div>
            <div style={S.muted}>{p.full_name} · {p.phone} · ★ {p.rating_count ? Number(p.rating_avg).toFixed(1) + ' (' + p.rating_count + ')' : 'no reviews'} · {p.jobs_completed} jobs · joined {fmtDate(p.created_at)}</div>
          </div>
        );
      })}
      {data && !data.length && <div style={S.card}><p style={S.muted}>No providers match.</p></div>}
    </div>
  );
}

function ProviderDetail({ id, onBack }) {
  const { data: p, error, reload } = useLoad(function () { return A('/providers/' + id); }, [id]);
  const [msg, setMsg] = useState(null);
  const [note, setNote] = useState('');
  function setStatus(status) {
    if ((status === 'rejected' || status === 'suspended') && !note.trim()) { setMsg({ err: true, text: 'Add a note explaining why. The provider sees it.' }); return; }
    A('/providers/' + id + '/status', 'POST', { status: status, note: note }).then(function () { setMsg({ text: 'Updated.' }); reload(); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  function review(docId, status) {
    const n = status === 'rejected' ? window.prompt('Why is this document rejected?') : '';
    if (status === 'rejected' && n === null) return;
    A('/documents/' + docId + '/review', 'POST', { status: status, note: n }).then(reload).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  if (error) return <Msg m={{ err: true, text: error }} />;
  if (!p) return <p style={S.muted}>Loading…</p>;
  return (
    <div>
      <button style={{ ...S.btnGhost, marginBottom: 10 }} onClick={onBack}>← Back</button>
      <div style={S.card}>
        <h3 style={S.h3}>{CAT[p.category_id].icon} {p.business_name || p.full_name} · {p.status.replace('_', ' ')}</h3>
        <div style={S.grid(200)}>
          <Stat label="Name" value={p.full_name} /><Stat label="Phone" value={p.phone} /><Stat label="Email" value={p.email || '-'} /><Stat label="ID" value={(p.id_type || '') + ' ' + (p.id_number || '')} />
          <Stat label="Team size" value={p.team_size} /><Stat label="Jobs per day" value={p.max_jobs_per_day} /><Stat label="Rating" value={p.rating_count ? Number(p.rating_avg).toFixed(1) + ' (' + p.rating_count + ')' : 'none'} /><Stat label="Jobs completed" value={p.jobs_completed} />
        </div>
        <div style={{ marginTop: 8, fontSize: '0.84rem' }}>
          <div><strong>Performance:</strong> {p.performance.total_jobs} jobs · {p.performance.completed} completed · {p.performance.cancelled} cancelled · {p.performance.disputed} disputed</div>
          {p.experience && <div><strong>Experience:</strong> {p.experience}</div>}
          {p.references_text && <div><strong>References:</strong> {p.references_text}</div>}
          {p.equipment && <div><strong>Equipment:</strong> {p.equipment}</div>}
          {p.business_reg_no && <div><strong>Business reg:</strong> {p.business_reg_no}</div>}
          {p.approved_products && <div><strong>Products:</strong> {p.approved_products}</div>}
          {p.safety_procedures && <div><strong>Safety procedures:</strong> {p.safety_procedures}</div>}
          {p.prep_instructions && <div><strong>Customer preparation:</strong> {p.prep_instructions}</div>}
          <div><strong>Bank:</strong> {p.account_number ? p.bank_name + ' · ' + p.account_number + ' · ' + p.account_name : 'not added'}</div>
        </div>
      </div>
      <IdentityCard p={p} onDone={reload} />
      {(p.portfolio || []).length > 0 && (
        <div style={S.card}>
          <h3 style={S.h3}>Photos of their work ({p.portfolio.length})</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))', gap: 8 }}>
            {p.portfolio.map(function (x) {
              return <div key={x.id}><a href={x.url} target="_blank" rel="noopener noreferrer"><img src={x.url} alt="" loading="lazy" style={{ width: '100%', height: 90, objectFit: 'cover', borderRadius: 8 }} /></a>
                {x.caption && <div style={S.muted}>{x.caption}</div>}
                <button type="button" style={{ ...S.btnGhost, padding: '2px 8px', fontSize: '0.7rem', marginTop: 2 }} onClick={function () { if (window.confirm('Remove this photo?')) A('/providers/' + id + '/portfolio/' + x.id, 'DELETE').then(reload).catch(function (e) { setMsg({ err: true, text: e.message }); }); }}>Remove</button></div>;
            })}
          </div>
        </div>
      )}
      {p.safety_reports && p.safety_reports.total > 0 && (
        <div style={{ ...S.card, borderColor: p.safety_reports.open ? '#dc2626' : '#e2e8f0' }}>
          <h3 style={S.h3}>🛡️ Safety reports against this provider ({p.safety_reports.total}, {p.safety_reports.open} open)</h3>
          {p.safety_reports.items.map(function (r) { return <div key={r.id} style={{ fontSize: '0.82rem', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}><strong>{r.category.replace(/_/g, ' ')}</strong> · {r.status} · {fmtDate(r.created_at)}</div>; })}
          <div style={S.muted}>Open the Safety reports tab to review them.</div>
        </div>
      )}
      <div style={S.card}>
        <h3 style={S.h3}>Documents</h3>
        {p.svc_provider_documents.length === 0 && <div style={S.muted}>None uploaded.</div>}
        {p.svc_provider_documents.map(function (d) {
          return (
            <div key={d.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
              <strong style={{ minWidth: 150, fontSize: '0.84rem' }}>{d.doc_type.replace(/_/g, ' ')}</strong>
              {d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" style={{ color: DARK, fontWeight: 700 }}>Open</a> : <span style={S.muted}>unavailable</span>}
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: d.status === 'approved' ? '#15803d' : d.status === 'rejected' ? '#dc2626' : '#b45309' }}>{d.status}{d.note ? ' - ' + d.note : ''}</span>
              <button style={S.btn} onClick={function () { review(d.id, 'approved'); }}>Approve</button>
              <button style={S.btnDanger} onClick={function () { review(d.id, 'rejected'); }}>Reject</button>
            </div>
          );
        })}
        {p.svc_provider_vehicles.map(function (v) { return <div key={v.id} style={{ fontSize: '0.82rem', padding: '6px 0' }}>🚚 {v.vehicle_type.replace('_', ' ')} · {v.plate_number || 'no plate'} · {v.capacity_kg || '?'} kg · {v.workers_available} workers {(v.photo_urls || []).map(function (u) { return <a key={u} href={u} target="_blank" rel="noopener noreferrer" style={{ marginLeft: 6 }}>photo</a>; })}</div>; })}
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Services and areas</h3>
        <div style={{ fontSize: '0.82rem' }}>{p.svc_provider_services.map(function (s) { return <div key={s.id}>{(function () {
          const st = s.approval_status || 'approved', col = st === 'approved' ? '#15803d' : st === 'rejected' ? '#dc2626' : '#b45309';
          return <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', marginRight: 8, flexWrap: 'wrap' }}>
            <strong style={{ color: col }}>{st === 'pending' ? 'NEEDS APPROVAL' : st.toUpperCase()}</strong>
            {st !== 'approved' && <button type="button" style={{ ...S.btn, padding: '2px 10px', fontSize: '0.72rem' }} onClick={function () { A('/providers/' + id + '/services/' + s.subcategory_code + '/review', 'POST', { decision: 'approved' }).then(reload).catch(function (e) { setMsg({ err: true, text: e.message }); }); }}>Approve</button>}
            {st !== 'rejected' && <button type="button" style={{ ...S.btnDanger, padding: '2px 10px', fontSize: '0.72rem' }} onClick={function () { const n = window.prompt('Why is this service not approved? The provider sees this.'); if (!n) return; A('/providers/' + id + '/services/' + s.subcategory_code + '/review', 'POST', { decision: 'rejected', note: n }).then(reload).catch(function (e) { setMsg({ err: true, text: e.message }); }); }}>Reject</button>}
          </span>;
        })()}{s.subcategory_code.replace(/_/g, ' ')}: start {naira(s.base_price)}, unit {naira(s.unit_price)}{s.quote_only ? ' (quote only)' : ''}{s.extras && (s.extras.electronics || s.extras.stairs || s.extras.heavy) ? ' · extras: electronics ' + naira(s.extras.electronics || 0) + ', stairs ' + naira(s.extras.stairs || 0) + ', heavy ' + naira(s.extras.heavy || 0) : ''}</div>; })}
          {(p.svc_provider_routes || []).length > 0 && (
            <div style={{ marginTop: 8 }}>
              <strong>Route prices ({p.svc_provider_routes.length})</strong>
              {p.svc_provider_routes.map(function (r) { return <div key={r.id} style={{ opacity: r.active === false ? 0.5 : 1 }}>🛣️ {r.from_area} → {r.to_area}{r.vehicle_type ? ' · ' + r.vehicle_type.replace(/_/g, ' ') : ' · any vehicle'}: <strong>{naira(r.price)}</strong>{r.active === false ? ' (off)' : ''}</div>; })}
            </div>
          )}
        </div>
        <div style={{ fontSize: '0.82rem', marginTop: 6 }}>{p.svc_provider_areas.map(function (a) { return <div key={a.id}>📍 {a.city}, {a.state} · {a.radius_km} km {a.lat ? '· GPS set' : '· no GPS (city match only)'}</div>; })}</div>
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Decision</h3>
        <Field label="Note to provider (required for reject / suspend)"><input style={S.input} value={note} onChange={function (e) { setNote(e.target.value); }} /></Field>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <button style={S.btn} onClick={function () { setStatus('verified'); }}>Verify</button>
          <button style={S.btnGhost} onClick={function () { setStatus('under_review'); }}>Mark under review</button>
          <button style={S.btnDanger} onClick={function () { setStatus('rejected'); }}>Reject</button>
          <button style={S.btnDanger} onClick={function () { setStatus('suspended'); }}>Suspend</button>
        </div>
        <Msg m={msg} />
        {p.reviews.length > 0 && <div style={{ marginTop: 12 }}><strong style={{ fontSize: '0.84rem' }}>Recent reviews</strong>{p.reviews.map(function (r, i) { return <div key={i} style={{ fontSize: '0.8rem' }}>{'★'.repeat(r.rating)} {r.comment}</div>; })}</div>}
      </div>
    </div>
  );
}

const MATCH_STYLE = { match: ['Name matches', '#15803d'], partial: ['Partial match', '#b45309'], mismatch: ['Name mismatch', '#dc2626'], accepted: ['Accepted by admin', '#1565c0'], unverified: ['ID not verified', '#b45309'], unknown: ['No ID data', '#64748b'] };
function NameBadge({ v }) {
  const m = MATCH_STYLE[v] || MATCH_STYLE.unknown;
  return <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fff', background: m[1], borderRadius: 10, padding: '2px 8px' }}>{m[0]}</span>;
}
// Typed name vs the official NIMC / CAC name, with the admin actions: ask for a correction, accept the difference, or clear.
function IdentityCard({ p, onDone }) {
  const ic = p.identity_check;
  const [msg, setMsg] = useState(null);
  if (!ic) return null;
  function send(kind, action) {
    let note = '';
    if (action === 'use_official') {
      const c = kind === 'nin' ? ic.id : ic.business;
      if (!window.confirm('Change "' + ((kind === 'nin' ? p.full_name : p.business_name) || '(empty)') + '" to "' + c.verified_name + '"?\n\nOnly do this if you are sure this ' + (kind === 'nin' ? 'NIN' : 'RC/BN number') + ' belongs to this provider. If it may be someone else\'s, cancel and reject or suspend them instead.')) return;
    }
    if (action === 'request_correction') { note = window.prompt('Tell the provider what to correct (they are notified):'); if (!note || !note.trim()) return; }
    if (action === 'accept') { note = window.prompt('Reason for accepting this difference (recorded):'); if (!note || !note.trim()) return; }
    idApi('/admin/review', 'POST', { subject_type: 'provider', subject_id: p.id, kind: kind, action: action, note: note }).then(function () { setMsg({ text: 'Saved.' }); onDone(); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  function row(kind, title, typed, c, extra) {
    const bad = c.name_match === 'partial' || c.name_match === 'mismatch';
    return (
      <div style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><strong style={{ fontSize: '0.86rem' }}>{title}</strong><NameBadge v={c.status === 'verified' ? c.name_match : (c.status === 'unverified' ? 'unverified' : 'unknown')} />{c.review_status === 'correction_requested' && <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309' }}>Correction requested{c.review_note ? ': ' + c.review_note : ''}</span>}{c.review_status === 'accepted' && <span style={{ fontSize: '0.74rem', color: '#1565c0' }}>Reason: {c.review_note}</span>}</div>
        <div style={{ fontSize: '0.82rem' }}>Typed by provider: <strong>{typed || '-'}</strong>{extra ? ' · ' + extra : ''}</div>
        <div style={{ fontSize: '0.82rem' }}>Official record: <strong>{c.verified_name || (c.status === 'not_checked' ? 'not checked (' + (c.type || 'ID type') + ')' : 'no Prembly record on file')}</strong>{c.company_status ? ' · ' + c.company_status : ''}</div>
        <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
          {bad && <button style={S.btnGhost} onClick={function () { send(kind, 'use_official'); }}>Use official name</button>}
          {bad && <button style={S.btnGhost} onClick={function () { send(kind, 'request_correction'); }}>Request correction</button>}
          {bad && <button style={S.btnGhost} onClick={function () { send(kind, 'accept'); }}>Accept difference</button>}
          {c.review_status && <button style={S.btnGhost} onClick={function () { send(kind, 'clear'); }}>Clear review</button>}
        </div>
      </div>
    );
  }
  return (
    <div style={S.card}>
      <h3 style={S.h3}>Identity check</h3>
      {row('nin', 'Person (' + (ic.id.type || 'ID') + ')', p.full_name, ic.id, p.id_number ? 'ID ' + p.id_number : '')}
      {ic.business && row('cac', 'Business registration', p.business_name, ic.business, ic.business.reg_no ? 'Reg ' + ic.business.reg_no : '')}
      <div style={S.muted}>A provider cannot be verified while a name is a mismatch unless you accept the difference or they correct it.</div>
      <Msg m={msg} />
    </div>
  );
}

function SafetyReports({ onOpen }) {
  const [status, setStatus] = useState('');
  const { data, error, reload } = useLoad(function () { return A('/safety-reports' + (status ? '?status=' + status : '')); }, [status]);
  const [msg, setMsg] = useState(null);
  function setS(id, st) {
    let note = '';
    if (st === 'resolved' || st === 'dismissed') { note = window.prompt('What was decided? (the person who reported is told)'); if (!note || !note.trim()) return; }
    A('/safety-reports/' + id + '/status', 'POST', { status: st, note: note }).then(function () { setMsg({ text: 'Updated.' }); reload(); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  return (
    <div>
      <div style={{ marginBottom: 10 }}><select style={{ ...S.input, width: 200 }} value={status} onChange={function (e) { setStatus(e.target.value); }}><option value="">All reports</option>{['open', 'reviewing', 'resolved', 'dismissed'].map(function (x) { return <option key={x} value={x}>{x}</option>; })}</select></div>
      <Msg m={msg} />
      {error && <Msg m={{ err: true, text: error }} />}
      {(data || []).map(function (r) {
        const live = r.status === 'open' || r.status === 'reviewing';
        const n = r.reports_against_this_user || { total: 0 };
        return (
          <div key={r.id} style={{ ...S.card, borderColor: r.status === 'open' ? '#dc2626' : '#e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 800, color: NAVY }}>🛡️ {r.category.replace(/_/g, ' ')} · {r.svc_bookings ? r.svc_bookings.ref : ''}</div>
              <span style={{ fontWeight: 800, fontSize: '0.74rem', color: r.status === 'open' ? '#dc2626' : r.status === 'reviewing' ? '#b45309' : '#64748b' }}>{r.status.toUpperCase()}</span>
            </div>
            <div style={S.muted}>Reported by the {r.reporter_role} on {fmtDate(r.created_at)} · against the {r.reporter_role === 'customer' ? 'provider' + (r.reported_name ? ' ' + r.reported_name : '') + (r.reported_phone ? ' (' + r.reported_phone + ')' : '') : 'customer'} · <strong style={{ color: n.total > 1 ? '#dc2626' : undefined }}>{n.total} report{n.total === 1 ? '' : 's'} against this person</strong></div>
            {r.details && <p style={{ fontSize: '0.86rem', margin: '8px 0' }}>{r.details}</p>}
            {(r.photo_urls || []).length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{r.photo_urls.map(function (u) { return <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} /></a>; })}</div>}
            {r.admin_note && <div style={{ fontSize: '0.8rem', marginTop: 6 }}><strong>Decision:</strong> {r.admin_note}</div>}
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              <button style={S.btnGhost} onClick={function () { onOpen(r.booking_id); }}>Open booking</button>
              {r.status === 'open' && <button style={S.btnGhost} onClick={function () { setS(r.id, 'reviewing'); }}>Mark reviewing</button>}
              {live && <button style={S.btn} onClick={function () { setS(r.id, 'resolved'); }}>Resolve</button>}
              {live && <button style={S.btnGhost} onClick={function () { setS(r.id, 'dismissed'); }}>Dismiss</button>}
            </div>
          </div>
        );
      })}
      {data && !data.length && <div style={S.card}><p style={S.muted}>No safety reports.</p></div>}
    </div>
  );
}

function Bookings({ onOpen }) {
  const [f, setF] = useState({ status: '', category: '', city: '', q: '' });
  const qs = Object.keys(f).filter(function (k) { return f[k]; }).map(function (k) { return k + '=' + encodeURIComponent(f[k]); }).join('&');
  const { data, error } = useLoad(function () { return A('/bookings?' + qs); }, [qs]);
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <select style={{ ...S.input, width: 190 }} value={f.status} onChange={function (e) { setF({ ...f, status: e.target.value }); }}><option value="">All statuses</option>{Object.keys(STATUS).map(function (s) { return <option key={s} value={s}>{STATUS[s][0]}</option>; })}</select>
        <select style={{ ...S.input, width: 190 }} value={f.category} onChange={function (e) { setF({ ...f, category: e.target.value }); }}><option value="">All services</option>{Object.keys(CAT).map(function (c) { return <option key={c} value={c}>{CAT[c].name}</option>; })}</select>
        <input style={{ ...S.input, width: 150 }} placeholder="City" value={f.city} onChange={function (e) { setF({ ...f, city: e.target.value }); }} />
        <input style={{ ...S.input, width: 150 }} placeholder="Booking ref" value={f.q} onChange={function (e) { setF({ ...f, q: e.target.value }); }} />
      </div>
      {error && <Msg m={{ err: true, text: error }} />}
      {(data || []).map(function (b) {
        const pr = b.svc_providers;
        return (
          <div key={b.id} style={{ ...S.card, cursor: 'pointer' }} onClick={function () { onOpen(b.id); }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><div style={{ fontWeight: 800, color: NAVY }}>{CAT[b.category_id].icon} {b.ref} · {b.city}</div><Badge status={b.status} /></div>
            <div style={S.muted}>{fmtDay(b.scheduled_date)} · {b.pricing_mode}{b.chosen_provider_name ? ' · customer chose ' + b.chosen_provider_name : ''} · {b.agreed_amount ? naira(b.agreed_amount) : naira(b.estimate_low) + ' - ' + naira(b.estimate_high)} · provider: {pr ? (pr.business_name || pr.full_name) : 'none yet'}</div>
          </div>
        );
      })}
      {data && !data.length && <div style={S.card}><p style={S.muted}>No bookings match.</p></div>}
    </div>
  );
}

function BookingDetail({ id, onBack }) {
  const { data: d, error, reload } = useLoad(function () { return A('/bookings/' + id); }, [id]);
  const [msg, setMsg] = useState(null);
  const [assign, setAssign] = useState({ provider_id: '', amount: '' });
  const provs = useLoad(function () { return d ? A('/providers?status=verified&category=' + d.booking.category_id) : Promise.resolve([]); }, [d && d.booking.category_id]);
  function run(p, okText) { return p.then(function () { setMsg({ text: okText || 'Done.' }); reload(); }).catch(function (e) { setMsg({ err: true, text: e.message }); }); }
  if (error) return <Msg m={{ err: true, text: error }} />;
  if (!d) return <p style={S.muted}>Loading…</p>;
  const b = d.booking;
  const cancellable = ['REQUESTED', 'MATCHING', 'PROVIDER_ACCEPTED', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS', 'COMPLETED', 'DISPUTED'].indexOf(b.status) !== -1;
  return (
    <div>
      <button style={{ ...S.btnGhost, marginBottom: 10 }} onClick={onBack}>← Back</button>
      <div style={S.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}><h3 style={{ ...S.h3, margin: 0 }}>{CAT[b.category_id].icon} {b.ref} · {b.subcategory_code.replace(/_/g, ' ')}</h3><Badge status={b.status} /></div>
        <div style={{ ...S.grid(200), marginTop: 10 }}>
          <Stat label="Customer" value={d.customer ? (d.customer.full_name || d.customer.email) : '-'} /><Stat label="Customer phone" value={d.customer && d.customer.phone || '-'} />
          <Stat label="When" value={fmtDay(b.scheduled_date) + ' ' + (b.scheduled_time || '')} /><Stat label="Mode" value={b.pricing_mode} />
          <Stat label="Estimate" value={naira(b.estimate_low) + ' - ' + naira(b.estimate_high)} /><Stat label="Agreed price" value={naira(b.agreed_amount)} />
          <Stat label="Search radius" value={(b.search_radius_km || '-') + ' km · round ' + b.search_round} />
        </div>
        <div style={{ fontSize: '0.84rem', marginTop: 8 }}>
          <div><strong>Address:</strong> {b.address}, {b.city} {b.dest_address ? '→ ' + b.dest_address : ''} {b.distance_km ? '(' + b.distance_km + ' km)' : ''}</div>
          <div style={{ wordBreak: 'break-word' }}><strong>Details:</strong> {JSON.stringify(b.details)}</div>
          {b.cancel_reason && <div><strong>Cancel reason:</strong> {b.cancel_reason} ({b.cancelled_by})</div>}
          {b.safety_record && <div><strong>Safety record:</strong> {JSON.stringify(b.safety_record)}</div>}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>{[].concat(d.photo_urls, d.before_photo_urls, d.completion_photo_urls).map(function (u) { return <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" style={{ width: 70, height: 70, objectFit: 'cover', borderRadius: 8 }} /></a>; })}</div>
        <Msg m={msg} />
      </div>
      {['REQUESTED', 'MATCHING', 'PROVIDER_ACCEPTED'].indexOf(b.status) !== -1 && (
        <div style={S.card}>
          <h3 style={S.h3}>Assign a provider manually</h3>
          <div style={S.grid(220)}>
            <Field label="Verified provider"><select style={S.input} value={assign.provider_id} onChange={function (e) { setAssign({ ...assign, provider_id: e.target.value }); }}><option value="">Choose…</option>{(provs.data || []).map(function (p) { return <option key={p.id} value={p.id}>{p.business_name || p.full_name} ({p.base_city || ''})</option>; })}</select></Field>
            <Field label="Price for the customer (₦)"><input style={S.input} type="number" value={assign.amount} onChange={function (e) { setAssign({ ...assign, amount: e.target.value }); }} /></Field>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button style={S.btn} disabled={!assign.provider_id || !assign.amount} onClick={function () { run(A('/bookings/' + id + '/assign', 'POST', assign), 'Assigned. The customer will confirm and pay.'); }}>Assign</button>
            {b.status !== 'PROVIDER_ACCEPTED' && <button style={S.btnGhost} onClick={function () { run(A('/bookings/' + id + '/redispatch', 'POST', {}), 'Search restarted.'); }}>Search again</button>}
          </div>
        </div>
      )}
      <div style={S.card}>
        <h3 style={S.h3}>Money</h3>
        {d.payments.map(function (p) { return <div key={p.id} style={{ fontSize: '0.82rem' }}>Payment {p.reference}: {naira(p.amount)} · {p.status}{Number(p.refunded_amount) ? ' · refunded ' + naira(p.refunded_amount) : ''}</div>; })}
        {d.commission && <div style={{ fontSize: '0.84rem', marginTop: 4 }}>Gross {naira(d.commission.gross_amount)} · GetHome {d.commission.commission_pct}% = <strong>{naira(d.commission.commission_amount)}</strong> · Provider <strong>{naira(d.commission.provider_amount)}</strong> · ledger: {d.commission.status}</div>}
        {d.refunds.map(function (r) { return <div key={r.id} style={{ fontSize: '0.8rem', color: r.status === 'failed' ? '#dc2626' : '#475569' }}>Refund {naira(r.amount)} · {r.status}{r.error ? ' - ' + r.error : ''} · {r.reason}</div>; })}
        {d.payments.some(function (p) { return p.status === 'paid' || p.status === 'partially_refunded'; }) && (
          <button style={{ ...S.btnGhost, marginTop: 8 }} onClick={function () {
            const a = window.prompt('Refund amount (₦)?'); if (!a) return;
            const r = window.prompt('Reason for the refund?') || 'Admin refund';
            run(A('/refunds', 'POST', { booking_id: id, amount: a, reason: r }), 'Refund sent.');
          }}>Issue a refund</button>
        )}
      </div>
      {d.disputes.map(function (x) { return <DisputeCard key={x.id} d={x} paidMax={d.payments[0] ? Number(d.payments[0].amount) : 0} onDone={reload} />; })}
      {cancellable && <div style={S.card}><button style={S.btnDanger} onClick={function () { const why = window.prompt('Reason for cancelling this booking?'); if (why === null) return; const waive = window.confirm('Waive the cancellation fee and refund the customer in full?'); run(A('/bookings/' + id + '/cancel', 'POST', { reason: why, waive_fee: waive }), 'Booking cancelled.'); }}>Cancel booking</button></div>}
      <div style={S.card}>
        <h3 style={S.h3}>Providers asked ({d.offers.length}) and quotes ({d.quotes.length})</h3>
        {d.chosen_provider && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 8, fontSize: '0.84rem', marginBottom: 6 }}>⭐ <strong>Customer chose:</strong> {d.chosen_provider.name}{(function () { const o = d.offers.find(function (x) { return x.provider_id === d.chosen_provider.id; }); return o && o.proposed_amount ? ' · their price ' + naira(o.proposed_amount) : ''; })()}</div>}
        {d.offers.map(function (o) { return <div key={o.id} style={{ fontSize: '0.8rem' }}>{o.svc_providers ? (o.svc_providers.business_name || o.svc_providers.full_name) : o.provider_id} · {o.status} · {o.distance_km !== null ? o.distance_km + ' km' : 'city match'} · round {o.round}{o.proposed_amount ? ' · ' + naira(o.proposed_amount) : ''}</div>; })}
        {d.quotes.map(function (q) { return <div key={q.id} style={{ fontSize: '0.8rem' }}>Quote {naira(q.amount)} · {q.status} {q.message ? '· ' + q.message : ''}</div>; })}
      </div>
      {d.messages.length > 0 && <div style={S.card}><h3 style={S.h3}>Messages</h3>{d.messages.map(function (m) { return <div key={m.id} style={{ fontSize: '0.8rem' }}><strong>{m.sender_role}:</strong> {m.body}</div>; })}</div>}
      <div style={S.card}><h3 style={S.h3}>History</h3>{d.history.map(function (h) { return <div key={h.id} style={{ fontSize: '0.8rem' }}><strong>{h.to_status}</strong> · {h.actor_type} · {fmtDate(h.created_at)} {h.note ? '· ' + h.note : ''}</div>; })}</div>
    </div>
  );
}

function DisputeCard({ d, paidMax, onDone }) {
  const [note, setNote] = useState('');
  const [amt, setAmt] = useState('');
  const [msg, setMsg] = useState(null);
  const open = d.status === 'open';
  function resolve(outcome) {
    A('/disputes/' + d.id + '/resolve', 'POST', { outcome: outcome, note: note, refund_amount: amt }).then(function () { onDone(); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  return (
    <div style={{ ...S.card, borderColor: open ? '#dc2626' : '#e2e8f0' }}>
      <h3 style={S.h3}>Dispute ({d.raised_by_role}): {d.reason} · {d.status.replace(/_/g, ' ')}</h3>
      {d.details && <div style={{ fontSize: '0.84rem' }}>{d.details}</div>}
      {d.resolution_note && <div style={{ fontSize: '0.84rem' }}><strong>Resolution:</strong> {d.resolution_note}</div>}
      {open && (
        <div>
          <Field label="Decision note (sent to both sides)"><input style={S.input} value={note} onChange={function (e) { setNote(e.target.value); }} /></Field>
          <Field label="Partial refund amount (₦), only for a split decision"><input style={{ ...S.input, maxWidth: 200 }} type="number" value={amt} onChange={function (e) { setAmt(e.target.value); }} /></Field>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <button style={S.btnDanger} onClick={function () { if (window.confirm('Refund the customer in full' + (paidMax ? ' (₦' + paidMax.toLocaleString() + ')' : '') + '?')) resolve('refund'); }}>Refund customer in full</button>
            <button style={S.btnGhost} disabled={!amt} onClick={function () { resolve('split'); }}>Partial refund, pay provider the rest</button>
            <button style={S.btn} onClick={function () { resolve('provider'); }}>Release payment to provider</button>
          </div>
          <Msg m={msg} />
        </div>
      )}
    </div>
  );
}

function Disputes({ onOpen }) {
  const { data, error } = useLoad(function () { return A('/disputes'); }, []);
  return (
    <div>
      {error && <Msg m={{ err: true, text: error }} />}
      {(data || []).map(function (d) {
        return <div key={d.id} style={{ ...S.card, cursor: 'pointer', borderColor: d.status === 'open' ? '#dc2626' : '#e2e8f0' }} onClick={function () { onOpen(d.booking_id); }}><div style={{ fontWeight: 800, color: NAVY }}>{d.svc_bookings ? d.svc_bookings.ref : ''} · {d.reason}</div><div style={S.muted}>raised by {d.raised_by_role} · {fmtDate(d.created_at)} · {d.status.replace(/_/g, ' ')}</div></div>;
      })}
      {data && !data.length && <div style={S.card}><p style={S.muted}>No disputes. 🎉</p></div>}
    </div>
  );
}

function Finance() {
  const [f, setF] = useState({ from: '', to: '', category: '', status: '' });
  const qs = Object.keys(f).filter(function (k) { return f[k]; }).map(function (k) { return k + '=' + encodeURIComponent(f[k]); }).join('&');
  const { data, error, reload } = useLoad(function () { return A('/finance?' + qs); }, [qs]);
  const refunds = useLoad(function () { return A('/refunds'); }, []);
  const [msg, setMsg] = useState(null);
  function run(p, ok) { return p.then(function (r) { setMsg({ text: (r && r.message) || ok || 'Done.' }); reload(); refunds.reload(); }).catch(function (e) { setMsg({ err: true, text: e.message }); }); }
  function csv() {
    fetch(API + '/api/services/admin/finance.csv?' + qs, { headers: { Authorization: 'Bearer ' + localStorage.getItem('gh_token') } }).then(function (r) { return r.blob(); }).then(function (b) {
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'gethome-services-finance.csv'; a.click();
    });
  }
  if (error) return <Msg m={{ err: true, text: error }} />;
  if (!data) return <p style={S.muted}>Loading…</p>;
  return (
    <div>
      <div style={S.grid(180)}>
        <Stat label="Gross booking value" value={naira(data.gross)} /><Stat label="GetHome commission (earned)" value={naira(data.commission)} tone={GREEN} /><Stat label="Customer service fees" value={naira(data.service_fees)} tone={GREEN} />
        <Stat label="Commission held until confirmation" value={naira(data.commission_held)} /><Stat label="Provider earnings" value={naira(data.provider_earnings)} /><Stat label="Paid out to providers" value={naira(data.provider_paid_out)} />
      </div>
      <Msg m={msg} />
      <div style={{ ...S.card, marginTop: 12 }}>
        <h3 style={S.h3}>Payout requests</h3>
        {data.payouts.length === 0 && <div style={S.muted}>None.</div>}
        {data.payouts.map(function (p) {
          return (
            <div key={p.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: '0.82rem' }}>
              <strong>{naira(p.amount)}</strong> {p.svc_providers ? (p.svc_providers.business_name || p.svc_providers.full_name) : ''} · {p.bank_name} {p.account_number} {p.account_name} · <em>{p.status}</em>{p.note ? ' · ' + p.note : ''}
              {p.status === 'requested' && <>
                <button style={S.btn} onClick={function () { if (window.confirm('Send ' + naira(p.amount) + ' to ' + p.account_name + ' now via Flutterwave?')) run(A('/payouts/' + p.id + '/pay', 'POST', {})); }}>Pay via Flutterwave</button>
                <button style={S.btnGhost} onClick={function () { const n = window.prompt('Bank transfer reference / note (you paid outside Flutterwave):'); if (n !== null) run(A('/payouts/' + p.id + '/finish', 'POST', { ok: true, note: n }), 'Marked as paid.'); }}>Mark paid (manual)</button>
                <button style={S.btnDanger} onClick={function () { const n = window.prompt('Reason for rejecting?'); if (n !== null) run(A('/payouts/' + p.id + '/reject', 'POST', { note: n }), 'Rejected.'); }}>Reject</button>
              </>}
              {p.status === 'processing' && <>
                <button style={S.btnGhost} onClick={function () { run(A('/payouts/' + p.id + '/finish', 'POST', { ok: true, note: 'Confirmed in Flutterwave' }), 'Marked as paid.'); }}>Mark paid</button>
                <button style={S.btnGhost} onClick={function () { run(A('/payouts/' + p.id + '/finish', 'POST', { ok: false, note: 'Failed' }), 'Marked failed; balance restored.'); }}>Mark failed</button>
              </>}
            </div>
          );
        })}
      </div>
      {(refunds.data || []).filter(function (r) { return r.status !== 'processed'; }).length > 0 && (
        <div style={{ ...S.card, borderColor: '#dc2626' }}>
          <h3 style={S.h3}>Refunds needing action</h3>
          {(refunds.data || []).filter(function (r) { return r.status !== 'processed'; }).map(function (r) {
            return <div key={r.id} style={{ fontSize: '0.82rem', padding: '5px 0' }}>{r.svc_bookings && r.svc_bookings.ref} · {naira(r.amount)} · {r.status}{r.error ? ' (' + r.error + ')' : ''} · {r.reason} <button style={{ ...S.btn, marginLeft: 8 }} onClick={function () { run(A('/refunds/' + r.id + '/retry', 'POST', {}), 'Refund sent.'); }}>Retry</button></div>;
          })}
        </div>
      )}
      {data.stale_pending_payments.length > 0 && (
        <div style={{ ...S.card, borderColor: GOLD }}>
          <strong>{data.stale_pending_payments.length} payment(s) pending for over 10 minutes.</strong> <button style={{ ...S.btn, marginLeft: 8 }} onClick={function () { run(A('/reconcile', 'POST', {}).then(function (r) { return { message: 'Checked ' + r.checked + ', confirmed ' + r.confirmed + '.' }; })); }}>Reconcile with Flutterwave</button>
        </div>
      )}
      <div style={S.card}>
        <h3 style={S.h3}>Transaction ledger</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <input type="date" style={{ ...S.input, width: 160 }} value={f.from} onChange={function (e) { setF({ ...f, from: e.target.value }); }} />
          <input type="date" style={{ ...S.input, width: 160 }} value={f.to} onChange={function (e) { setF({ ...f, to: e.target.value }); }} />
          <select style={{ ...S.input, width: 170 }} value={f.category} onChange={function (e) { setF({ ...f, category: e.target.value }); }}><option value="">All services</option>{Object.keys(CAT).map(function (c) { return <option key={c} value={c}>{CAT[c].name}</option>; })}</select>
          <select style={{ ...S.input, width: 170 }} value={f.status} onChange={function (e) { setF({ ...f, status: e.target.value }); }}><option value="">All ledger states</option>{['held', 'earned', 'paid_out', 'reversed'].map(function (s) { return <option key={s} value={s}>{s}</option>; })}</select>
          <button style={S.btnDark} onClick={csv}>Export CSV</button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.78rem' }}>
            <thead><tr>{['Booking', 'Service', 'Provider', 'Gross', 'GetHome', 'Provider', 'Ledger', 'Booking status', 'Payment'].map(function (h) { return <th key={h} style={{ textAlign: 'left', padding: 6, borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>{h}</th>; })}</tr></thead>
            <tbody>{data.rows.map(function (r) {
              const b = r.svc_bookings || {}, pr = r.svc_providers || {};
              const td = { padding: 6, borderBottom: '1px solid #f1f5f9', whiteSpace: 'nowrap' };
              return <tr key={r.booking_id}><td style={td}>{b.ref}</td><td style={td}>{b.category_id}</td><td style={td}>{pr.business_name || pr.full_name}</td><td style={td}>{naira(r.gross_amount)}</td><td style={{ ...td, fontWeight: 800 }}>{naira(r.commission_amount)} ({r.commission_pct}%)</td><td style={td}>{naira(r.provider_amount)}</td><td style={td}>{r.status}</td><td style={td}>{b.status}</td><td style={td}>{r.payment ? r.payment.status : ''}</td></tr>;
            })}</tbody>
          </table>
          {!data.rows.length && <div style={S.muted}>No transactions in this view.</div>}
        </div>
      </div>
    </div>
  );
}

// Starting point for the Ghana (cedi) price rules, shown when none have been saved yet. Values are in GHS.
const GHS_RULES_START = { moving: { base: 200, per_km: 5, min_per_km: 2, max_per_km: 15, load_unload: 100, extra_worker: 50, packing: 120, estimate_spread_pct: 20,
  vehicle_multiplier: { small_van: 1, pickup: 1.2, small_truck: 1.8, medium_truck: 2.6, large_truck: 3.6, heavy_truck: 5 } },
  cleaning: { base: 150, per_room: 50, min_per_room: 20, max_per_room: 200, frequency_discount_pct: 10, estimate_spread_pct: 25 },
  fumigation: { base: 200, per_room: 45, min_per_room: 20, max_per_room: 160, estimate_spread_pct: 25, severity_multiplier: { low: 1, medium: 1.3, high: 1.7 } } };

function Config() {
  const { data, error, reload } = useLoad(function () { return A('/config'); }, []);
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(function () {
    if (!data) return;
    const s = data.settings;
    setV({ svc_enabled: s.enabled, svc_commission_pct: s.commission_pct, svc_booking_fee: s.booking_fee || 0, svc_radius_steps_km: s.radius_steps.join(','), svc_accept_window_minutes: s.accept_window_minutes, svc_quote_window_hours: s.quote_window_hours,
      svc_auto_confirm_hours: s.auto_confirm_hours, svc_min_payout: s.min_payout, svc_booking_fee_gh: s.booking_fee_gh || 0, svc_min_payout_gh: s.min_payout_gh, svc_price_rules_gh: JSON.stringify(Object.keys(s.price_rules_gh || {}).length ? s.price_rules_gh : GHS_RULES_START, null, 2), svc_pilot_cities: s.pilot_cities.join(', '),
      svc_cancel_policy: JSON.stringify(Object.assign({ free_before_hours: 24, late_fee_pct: 10, en_route_fee_pct: 50 }, s.cancel_policy), null, 2), svc_price_rules: JSON.stringify(s.price_rules, null, 2), svc_templates: JSON.stringify(s.templates || {}, null, 2) });
  }, [data]);
  if (error) return <Msg m={{ err: true, text: error }} />;
  if (!v) return <p style={S.muted}>Loading…</p>;
  const set = function (k, x) { setV(Object.assign({}, v, { [k]: x })); };
  function save() { A('/config', 'POST', v).then(function () { setMsg({ text: 'Saved. New bookings use these settings; existing paid bookings keep the commission rate they were paid under.' }); reload(); }).catch(function (e) { setMsg({ err: true, text: e.message }); }); }
  function toggle(type, id, active) { A('/catalog', 'POST', { type: type, id: id, active: active }).then(reload).catch(function (e) { setMsg({ err: true, text: e.message }); }); }
  return (
    <div>
      <div style={S.card}>
        <h3 style={S.h3}>Commission and matching</h3>
        <div style={S.grid(210)}>
          <Field label="Nigeria: customer service fee (₦ per booking)" hint="Added on top of the job price at payment and kept by GetHome. Not part of the provider's earnings or commission. Set 0 to turn off."><input style={S.input} type="number" min="0" max="100000" step="50" value={v.svc_booking_fee} onChange={function (e) { set('svc_booking_fee', e.target.value); }} /></Field>
          <Field label="GetHome commission (%)" hint="The provider receives the rest. Applies to bookings paid after you save."><input style={S.input} type="number" min="0" max="100" step="0.5" value={v.svc_commission_pct} onChange={function (e) { set('svc_commission_pct', e.target.value); }} /></Field>
          <Field label="Search radius steps (km)" hint="Comma separated, e.g. 5,10,20"><input style={S.input} value={v.svc_radius_steps_km} onChange={function (e) { set('svc_radius_steps_km', e.target.value); }} /></Field>
          <Field label="Provider acceptance window (minutes)"><input style={S.input} type="number" min="1" value={v.svc_accept_window_minutes} onChange={function (e) { set('svc_accept_window_minutes', e.target.value); }} /></Field>
          <Field label="Quotation window (hours)"><input style={S.input} type="number" min="1" value={v.svc_quote_window_hours} onChange={function (e) { set('svc_quote_window_hours', e.target.value); }} /></Field>
          <Field label="Auto-confirm a finished job after (hours)"><input style={S.input} type="number" min="1" value={v.svc_auto_confirm_hours} onChange={function (e) { set('svc_auto_confirm_hours', e.target.value); }} /></Field>
          <Field label="Nigeria: minimum withdrawal (₦)"><input style={S.input} type="number" min="0" value={v.svc_min_payout} onChange={function (e) { set('svc_min_payout', e.target.value); }} /></Field>
          <Field label="Ghana: customer service fee (GH₵ per booking)" hint="Charged in cedis to customers in Ghana regions. 0 = off."><input style={S.input} type="number" min="0" value={v.svc_booking_fee_gh} onChange={function (e) { set('svc_booking_fee_gh', e.target.value); }} /></Field>
          <Field label="Ghana: minimum withdrawal (GH₵)"><input style={S.input} type="number" min="0" value={v.svc_min_payout_gh} onChange={function (e) { set('svc_min_payout_gh', e.target.value); }} /></Field>
          <Field label="Pilot cities (empty = everywhere)" hint="Comma separated. Customers elsewhere see a coming-soon message."><input style={S.input} value={v.svc_pilot_cities} onChange={function (e) { set('svc_pilot_cities', e.target.value); }} /></Field>
          <Field label="Taking bookings"><select style={S.input} value={String(v.svc_enabled)} onChange={function (e) { set('svc_enabled', e.target.value === 'true'); }}><option value="true">Yes</option><option value="false">Paused</option></select></Field>
        </div>
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Cancellation policy (JSON)</h3>
        <div style={S.muted}>free_before_hours: free to cancel this long before the job. late_fee_pct / en_route_fee_pct: share of the amount paid kept as a fee (split like normal earnings).</div>
        <textarea style={{ ...S.input, minHeight: 90, fontFamily: 'monospace' }} value={v.svc_cancel_policy} onChange={function (e) { set('svc_cancel_policy', e.target.value); }} />
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Pricing rules (JSON)</h3>
        <div style={S.muted}>Platform base prices and the band providers must price inside (min_per_km / max_per_km, min_per_room / max_per_room), vehicle multipliers and fees used for estimates and instant bookings.</div>
        <textarea style={{ ...S.input, minHeight: 240, fontFamily: 'monospace' }} value={v.svc_price_rules} onChange={function (e) { set('svc_price_rules', e.target.value); }} />
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Ghana pricing rules in cedis (JSON)</h3>
        <div style={S.muted}>Same structure as above but every amount is in GH₵. Used for customers and providers in Ghana regions. Nothing is converted from naira.</div>
        <textarea style={{ ...S.input, minHeight: 240, fontFamily: 'monospace' }} value={v.svc_price_rules_gh} onChange={function (e) { set('svc_price_rules_gh', e.target.value); }} />
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Notification templates (JSON, optional)</h3>
        <div style={S.muted}>Override wording by event type, e.g. {'{"payment_confirmed":{"title":"Paid","message":"Booking {ref} is confirmed."}}'}. Types: new_request, provider_accepted, payment_confirmed, provider_en_route, job_started, job_completed, booking_cancelled, refund_update, no_provider.</div>
        <textarea style={{ ...S.input, minHeight: 90, fontFamily: 'monospace' }} value={v.svc_templates} onChange={function (e) { set('svc_templates', e.target.value); }} />
      </div>
      <button style={{ ...S.btn, width: '100%', padding: 14 }} onClick={save}>Save configuration</button>
      <Msg m={msg} />
      <div style={{ ...S.card, marginTop: 12 }}>
        <h3 style={S.h3}>Service categories</h3>
        {data.categories.map(function (c) { return <div key={c.id} style={{ padding: '4px 0' }}><label style={{ fontSize: '0.86rem', fontWeight: 700 }}><input type="checkbox" checked={c.active} onChange={function (e) { toggle('category', c.id, e.target.checked); }} /> {c.name}</label>
          <div style={{ marginLeft: 22 }}>{data.subcategories.filter(function (s) { return s.category_id === c.id; }).map(function (s) { return <label key={s.code} style={{ display: 'block', fontSize: '0.8rem' }}><input type="checkbox" checked={s.active} onChange={function (e) { toggle('subcategory', s.code, e.target.checked); }} /> {s.name}</label>; })}</div></div>; })}
        <h3 style={{ ...S.h3, marginTop: 10 }}>Vehicle categories</h3>
        {data.vehicle_types.map(function (t) { return <label key={t.code} style={{ display: 'block', fontSize: '0.8rem' }}><input type="checkbox" checked={t.active} onChange={function (e) { toggle('vehicle', t.code, e.target.checked); }} /> {t.name} (up to {t.max_bedrooms >= 99 ? 'any size' : t.max_bedrooms + ' bedroom'})</label>; })}
      </div>
    </div>
  );
}

function Alerts() {
  const n = useLoad(function () { return A('/notifications'); }, []);
  const a = useLoad(function () { return A('/audit'); }, []);
  return (
    <div>
      <div style={S.card}><h3 style={S.h3}>Admin alerts</h3>{(n.data || []).map(function (x) { return <div key={x.id} style={{ fontSize: '0.82rem', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}><strong>{x.title}</strong> · {x.message} <span style={S.muted}>{fmtDate(x.created_at)}</span></div>; })}{n.data && !n.data.length && <div style={S.muted}>Nothing yet.</div>}</div>
      <div style={S.card}><h3 style={S.h3}>Audit log</h3>{(a.data || []).map(function (x) { return <div key={x.id} style={{ fontSize: '0.78rem', padding: '3px 0' }}><strong>{x.action}</strong> {x.entity} {x.entity_id ? String(x.entity_id).slice(0, 8) : ''} · {x.actor_role} · {fmtDate(x.created_at)}</div>; })}</div>
    </div>
  );
}
