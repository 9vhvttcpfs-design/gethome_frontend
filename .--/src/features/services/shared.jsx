import { useState, useEffect, useCallback } from 'react';
import { countryOfState } from './nigeria';

// GetHome Services - shared helpers, brand tokens and small UI pieces.
export const API = import.meta.env.VITE_API_URL || 'https://gethome-backend-7ocr.onrender.com';
export const DARK = '#14532d', GREEN = '#27ae60', GOLD = '#c9a227', NAVY = '#0a2240';

export const S = {
  card: { backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e8edf3', boxShadow: '0 4px 18px rgba(10,34,64,0.07)', padding: 16, marginBottom: 12 },
  input: { padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: '0.88rem', width: '100%', boxSizing: 'border-box', background: '#fff', fontFamily: 'inherit' },
  label: { display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#475569', margin: '10px 0 4px' },
  btn: { padding: '10px 18px', border: 'none', borderRadius: 10, background: GREEN, color: '#fff', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' },
  btnDark: { padding: '10px 18px', border: 'none', borderRadius: 10, background: DARK, color: '#fff', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' },
  btnGhost: { padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', color: '#334155', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' },
  btnDanger: { padding: '9px 14px', border: 'none', borderRadius: 10, background: '#dc2626', color: '#fff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' },
  grid: function (min) { return { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(' + (min || 220) + 'px,1fr))', gap: 10 }; },
  h2: { color: DARK, fontSize: '1.2rem', fontWeight: 800, margin: '0 0 8px', letterSpacing: '-0.3px', borderLeft: '4px solid #22c55e', paddingLeft: 10 },
  h3: { color: NAVY, fontSize: '0.98rem', fontWeight: 800, margin: '0 0 8px' },
  muted: { color: '#64748b', fontSize: '0.82rem' },
};

export const CAT = {
  moving: { name: 'Moving & Relocation', icon: '🚚', blurb: 'Trucks and professional movers, matched to the size of your move.' },
  cleaning: { name: 'Cleaning Services', icon: '🧹', blurb: 'Home, office and post-construction cleaning by verified cleaners.' },
  fumigation: { name: 'Fumigation Services', icon: '🛡️', blurb: 'Pest control by qualified, permitted fumigators.' },
  interior_decor: { name: 'Interior Decor', icon: '🛋️', blurb: 'Interior design, finishing and styling. Decorators send you a quotation.' },
  security_systems: { name: 'Security Systems', icon: '📹', blurb: 'CCTV cameras, alarms, electric fences and access control. Installers send you a quotation.' },
  solar: { name: 'Solar & Inverter Installation', icon: '☀️', blurb: 'Solar panels, inverters and batteries. Installers send you a quotation.' },
};
// Services with no fixed or instant price: the customer describes the job and providers send a quotation.
export const QUOTE_CATS = ['interior_decor', 'security_systems', 'solar'];
export const DECOR_SCOPE_LABELS = { living_room: 'Living room', bedroom: 'Bedroom(s)', kitchen: 'Kitchen', bathroom: 'Bathroom(s)', office: 'Office', whole_home: 'The whole home', outdoor: 'Outdoor / balcony' };
export const SECURITY_FEATURE_LABELS = { cctv: 'CCTV cameras', night_vision: 'Night vision', remote_view: 'View on my phone', alarm: 'Burglar alarm', electric_fence: 'Electric fence', access_control: 'Access control (cards / fingerprint)', intercom: 'Intercom / video doorbell', gate_automation: 'Automatic gate' };
export const SOLAR_NEED_LABELS = { lights_fans: 'Lights and fans', tv_fridge: 'TV and refrigerator', freezer: 'Deep freezer', ac: 'Air conditioner(s)', pumping_machine: 'Water pumping machine', office_equipment: 'Office equipment', workshop: 'Workshop machines' };
export const STATUS = {
  REQUESTED: ['Requested', '#64748b'], MATCHING: ['Finding a provider', '#b45309'], PROVIDER_ACCEPTED: ['Provider accepted', '#0369a1'],
  PAYMENT_PENDING: ['Awaiting payment', '#b45309'], PAYMENT_CONFIRMED: ['Paid, booking confirmed', '#15803d'], PROVIDER_EN_ROUTE: ['Provider on the way', '#0369a1'],
  IN_PROGRESS: ['In progress', '#0369a1'], COMPLETED: ['Completed, please confirm', '#15803d'], SETTLEMENT_PENDING: ['Confirmed', '#15803d'], SETTLED: ['Closed', '#475569'],
  CANCELLED: ['Cancelled', '#dc2626'], REJECTED: ['Rejected', '#dc2626'], DISPUTED: ['Problem reported', '#dc2626'], REFUNDED: ['Refunded', '#7c3aed'],
};
// Money. Nigeria shows naira, Ghana shows cedis. Pass a currency ('NGN' | 'GHS') to override the screen default,
// which is set once per screen with setCurrency (a provider's own country, or the customer's chosen state).
let SCREEN_CUR = 'NGN';
export const setCurrency = function (c) { SCREEN_CUR = c === 'GHS' ? 'GHS' : 'NGN'; };
export const currencyOfState = function (state) { return countryOfState(state) === 'GH' ? 'GHS' : 'NGN'; };
export const currencySymbol = function (c) { return (c || SCREEN_CUR) === 'GHS' ? 'GH₵' : '₦'; };
export const naira = function (n, cur) {
  if (n === null || n === undefined || n === '') return '-';
  const c = cur || SCREEN_CUR;
  const v = parseFloat(n) || 0;
  return currencySymbol(c) + (c === 'GHS' ? Math.round(v * 100) / 100 : Math.round(v)).toLocaleString(c === 'GHS' ? 'en-GH' : 'en-NG');
};
export const fmtDate = function (d) { return d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : ''; };
export const fmtDay = function (d) { return d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : ''; };

export function api(path, method, body) {
  return fetch(API + '/api/services' + path, {
    method: method || 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('gh_token') },
    body: body && method !== 'GET' ? JSON.stringify(body) : undefined,
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok) { const e = new Error(j.error || 'Request failed (' + r.status + ')'); e.status = r.status; throw e; }
      return j;
    });
  });
}
export function uploadFile(file, purpose) {
  const fd = new FormData(); fd.append('file', file); fd.append('purpose', purpose || 'doc');
  return fetch(API + '/api/services/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + localStorage.getItem('gh_token') }, body: fd }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Upload failed'); return j; });
  });
}
// Flexible fetch hook: { data, error, loading, reload }
export function useLoad(loader, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const reload = useCallback(function () {
    return loader().then(function (d) { setState({ data: d, error: null, loading: false }); return d; })
      .catch(function (e) { setState(function (s) { return { data: s.data, error: e.message, loading: false }; }); });
  }, deps || []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(function () { reload(); }, [reload]);
  return Object.assign({ reload: reload }, state);
}

export function Msg({ m }) {
  if (!m) return null;
  return <div style={{ padding: '10px 12px', borderRadius: 10, margin: '8px 0', fontSize: '0.84rem', fontWeight: 600, background: m.err ? '#fef2f2' : '#f0fdf4', color: m.err ? '#b91c1c' : '#166534', border: '1px solid ' + (m.err ? '#fecaca' : '#bbf7d0') }}>{m.text}</div>;
}
// A provider's photos of their work (optional for providers). Customers open them on demand.
export function ProviderWork({ providerId }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  function toggle() {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (!data) api('/providers/' + providerId + '/portfolio').then(setData).catch(function () { setData({ items: [] }); });
  }
  if (!providerId) return null;
  return (
    <div style={{ marginTop: 6 }}>
      <button type="button" style={{ ...S.btnGhost, padding: '4px 10px', fontSize: '0.74rem' }} onClick={toggle}>{open ? 'Hide work photos' : '📷 See photos of their work'}</button>
      {open && (!data ? <div style={S.muted}>Loading…</div> : data.items.length === 0 ? <div style={S.muted}>This provider has not added work photos yet.</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))', gap: 6, marginTop: 6 }}>
          {data.items.map(function (x) {
            return <a key={x.id} href={x.url} target="_blank" rel="noopener noreferrer" title={x.caption || ''} style={{ display: 'block' }}><img src={x.url} alt={x.caption || 'Work photo'} loading="lazy" style={{ width: '100%', height: 96, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0' }} /></a>;
          })}
        </div>
      ))}
    </div>
  );
}
export const SERVICE_APPROVAL = { pending: ['Waiting for GetHome approval', '#b45309'], approved: ['Approved', '#15803d'], rejected: ['Not approved', '#dc2626'] };
export function Badge({ status }) {
  const s = STATUS[status] || [status, '#64748b'];
  return <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: '0.7rem', fontWeight: 800, color: s[1], background: s[1] + '1a', whiteSpace: 'nowrap' }}>{s[0]}</span>;
}
export function Field({ label, children, hint }) {
  return <div><label style={S.label}>{label}</label>{children}{hint && <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 3 }}>{hint}</div>}</div>;
}
export function Stat({ label, value, tone }) {
  return <div style={{ background: '#f4f7f5', borderRadius: 12, padding: '10px 12px' }}><div style={{ fontSize: '1.1rem', fontWeight: 800, color: tone || DARK }}>{value}</div><div style={{ fontSize: '0.7rem', color: '#64748b' }}>{label}</div></div>;
}
export function Tabs({ tabs, active, onChange }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <select aria-label="Choose a section" value={active} onChange={function (e) { onChange(e.target.value); }}
        style={{ width: '100%', maxWidth: 360, padding: '10px 12px', borderRadius: 10, border: '1.5px solid ' + DARK, background: '#fff', color: DARK, fontWeight: 700, fontSize: '0.92rem', cursor: 'pointer', fontFamily: 'inherit' }}>
        {active === '' && <option value="">Choose a section…</option>}
        {tabs.map(function (t) { return <option key={t[0]} value={t[0]}>{t[1]}</option>; })}
      </select>
    </div>
  );
}
// Multi-photo / document picker that uploads to the private bucket and reports the stored paths.
export function FilePicker({ label, purpose, max, paths, onChange, accept }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  function pick(e) {
    const files = Array.from(e.target.files || []).slice(0, (max || 4) - paths.length);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true); setErr('');
    Promise.all(files.map(function (f) { return uploadFile(f, purpose); })).then(function (r) { onChange(paths.concat(r.map(function (x) { return x.path; }))); })
      .catch(function (x) { setErr(x.message); }).finally(function () { setBusy(false); });
  }
  return (
    <div>
      <label style={S.label}>{label}</label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <input type="file" accept={accept || 'image/*'} multiple onChange={pick} disabled={busy || paths.length >= (max || 4)} style={{ fontSize: '0.8rem', maxWidth: '100%' }} />
        {busy && <span style={S.muted}>Uploading…</span>}
        {paths.length > 0 && <span style={{ ...S.muted, color: DARK, fontWeight: 700 }}>{paths.length} file{paths.length > 1 ? 's' : ''} added</span>}
        {paths.length > 0 && <button type="button" style={{ ...S.btnGhost, padding: '4px 10px' }} onClick={function () { onChange([]); }}>Clear</button>}
      </div>
      {err && <div style={{ color: '#b91c1c', fontSize: '0.76rem', marginTop: 4 }}>{err}</div>}
    </div>
  );
}
// "Use my current location". Tries a quick network fix first, then GPS, and says why when it fails.
export function useGeo() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [denied, setDenied] = useState(false);
  const get = function (cb) {
    if (!navigator.geolocation) { setErr('Location is not available on this device. Search for the address instead.'); return; }
    setBusy(true); setErr('');
    const done = function (p) { setBusy(false); setDenied(false); cb(Math.round(p.coords.latitude * 1e6) / 1e6, Math.round(p.coords.longitude * 1e6) / 1e6, p.coords.accuracy); };
    const fail = function (e) {
      setBusy(false);
      if (e && e.code === 1) setDenied(true);
      if (e && e.code === 1) setErr('Location is switched off for GetHome. Allow location for this app or site in your phone or browser settings, then try again. Or search for the address.');
      else if (e && e.code === 3) setErr('Finding your location took too long. Check that GPS or Wi-Fi is on and try again, or search for the address.');
      else setErr('Could not find your location. Turn on your phone location, or search for the address.');
    };
    navigator.geolocation.getCurrentPosition(done, function (e1) {
      if (e1 && e1.code === 1) { fail(e1); return; }
      navigator.geolocation.getCurrentPosition(done, fail, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 });
  };
  return { busy: busy, err: err, denied: denied, get: get };
}

// Shown when location is refused: one button. In the iPhone app it opens the app's settings page; elsewhere it asks again.
// When the person comes back to GetHome (or switches the permission on), the scan runs again by itself.
export function LocationHelp({ onRetry }) {
  const [tried, setTried] = useState(false);
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const cap = typeof window !== 'undefined' ? window.Capacitor : null;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document);
  const android = /Android/i.test(ua);
  useEffect(function () {
    if (!onRetry) return undefined;
    const again = function () { if (document.visibilityState === 'visible') onRetry(); };
    document.addEventListener('visibilitychange', again);
    window.addEventListener('focus', again);
    let perm = null;
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (r) { perm = r; r.onchange = function () { if (r.state === 'granted') onRetry(); }; }).catch(function () {});
    }
    return function () { document.removeEventListener('visibilitychange', again); window.removeEventListener('focus', again); if (perm) perm.onchange = null; };
  }, [onRetry]);
  function turnOn() {
    setTried(true);
    if (native && ios) { window.location.href = 'app-settings:'; return; }
    if (onRetry) onRetry();
  }
  const hint = native ? (android ? 'In Settings, open Apps, GetHome, Permissions, Location and allow it.' : '')
    : 'Go to your browser Website Settings for this site and turn on Location.';
  return (
    <div style={{ marginTop: 10, textAlign: 'center' }}>
      <button type="button" style={{ ...S.btn, padding: '12px 22px' }} onClick={turnOn}>📍 Turn on location</button>
      {tried && hint && <div style={{ ...S.muted, marginTop: 6 }}>{hint} We will scan again as soon as you come back.</div>}
    </div>
  );
}

// A tick-box that looks like one: a card with a real check mark, green when selected.
export function CheckCard({ checked, onChange, title, hint, compact }) {
  return (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: compact ? '8px 10px' : '11px 12px', border: '1.5px solid ' + (checked ? GREEN : '#cbd5e1'), background: checked ? '#f0fdf4' : '#fff', borderRadius: 12, cursor: 'pointer', transition: 'border-color .15s, background .15s' }}>
      <input type="checkbox" checked={!!checked} onChange={function (e) { onChange(e.target.checked); }} style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }} />
      <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, marginTop: 1, borderRadius: 6, border: '2px solid ' + (checked ? GREEN : '#94a3b8'), background: checked ? GREEN : '#fff', color: '#fff', fontSize: 15, fontWeight: 800, lineHeight: '18px', textAlign: 'center' }}>{checked ? '✓' : ''}</span>
      <span style={{ fontSize: compact ? '0.82rem' : '0.86rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.35 }}>{title}{hint && <span style={{ display: 'block', fontWeight: 400, color: '#64748b', fontSize: '0.76rem', marginTop: 2 }}>{hint}</span>}</span>
    </label>
  );
}
// Identity name-check endpoints live outside /api/services.
export function idApi(path, method, body, token) {
  return fetch(API + '/api/identity' + path, {
    method: method || 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || localStorage.getItem('gh_token')) },
    body: body && method !== 'GET' ? JSON.stringify(body) : undefined,
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok) { const e = new Error(j.error || 'Request failed (' + r.status + ')'); e.status = r.status; throw e; }
      return j;
    });
  });
}

// Safety pop-up shown after payment, before the other person's contact details are released.
// 'path' loads the wording from the server (it carries the right emergency numbers); onAccept saves the acceptance.
export function SafetyNotice({ path, onAccept, onClose, busy }) {
  const { data: n, error } = useLoad(function () { return api(path); }, [path]);
  const [ok, setOk] = useState(false);
  return (
    <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
      <div style={{ background: '#fff', borderRadius: 16, maxWidth: 520, width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: 18, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        {error && !n && <div><Msg m={{ err: true, text: error }} /><button style={S.btnGhost} onClick={onClose}>Close</button></div>}
        {!n && !error && <p style={S.muted}>Loading…</p>}
        {n && (
          <div>
            <h3 style={{ ...S.h2, fontSize: '1.1rem' }}>🛡️ {n.title}</h3>
            <p style={{ fontSize: '0.86rem', color: '#334155', margin: '0 0 10px' }}>{n.intro}</p>
            {n.sections.map(function (sec) {
              return (
                <div key={sec.heading} style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 800, color: NAVY, fontSize: '0.9rem', marginBottom: 4 }}>{sec.heading}</div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>{sec.bullets.map(function (b, i) { return <li key={i} style={{ marginBottom: 4 }}>{b}</li>; })}</ul>
                </div>
              );
            })}
            <CheckCard checked={ok} onChange={setOk} title={n.checkbox} />
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button style={S.btn} disabled={!ok || busy} onClick={function () { onAccept(); }}>{n.button}</button>
              <button style={S.btnGhost} onClick={onClose}>Not now</button>
            </div>
            <div style={{ ...S.muted, fontSize: '0.72rem', marginTop: 8 }}>Contact details stay hidden until you accept.</div>
          </div>
        )}
      </div>
    </div>
  );
}

// "Report a safety concern": goes straight to the GetHome team and does NOT pause the booking or the payout.
// 'path' is e.g. /bookings/ID/safety-report (customer) or /jobs/ID/safety-report (provider, pass providerId).
export function SafetyReportBox({ path, providerId }) {
  const [open, setOpen] = useState(false);
  const { data: cats } = useLoad(function () { return open ? api('/safety-report/categories') : Promise.resolve(null); }, [open]);
  const [category, setCategory] = useState('');
  const [details, setDetails] = useState('');
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [sent, setSent] = useState(false);
  function send() {
    setBusy(true); setMsg(null);
    api(path, 'POST', Object.assign({ category: category, details: details, photo_paths: photos }, providerId ? { provider_id: providerId } : {}))
      .then(function () { setSent(true); setCategory(''); setDetails(''); setPhotos([]); })
      .catch(function (e) { setMsg({ err: true, text: e.message }); }).finally(function () { setBusy(false); });
  }
  if (sent) return <div style={{ ...S.card, borderColor: GREEN }}><Msg m={{ text: 'Thank you. Your report has gone straight to the GetHome team and we will look into it.' }} /><button style={S.btnGhost} onClick={function () { setSent(false); setOpen(false); }}>Close</button></div>;
  if (!open) return <div style={{ ...S.card, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><button style={{ ...S.btnGhost, borderColor: '#f59e0b', color: '#92400e' }} onClick={function () { setOpen(true); }}>🛡️ Report a safety concern</button><span style={S.muted}>Goes straight to GetHome. It does not pause your booking.</span></div>;
  return (
    <div style={{ ...S.card, borderColor: '#f59e0b' }}>
      <h3 style={S.h3}>Report a safety concern</h3>
      <p style={S.muted}>If you are in danger, leave and call the police first. Then tell us what happened. {cats ? 'You can report up to ' + cats.window_days + ' days after the job.' : ''}</p>
      <Field label="What happened?"><select style={S.input} value={category} onChange={function (e) { setCategory(e.target.value); }}><option value="">Choose…</option>{((cats && cats.categories) || []).map(function (c) { return <option key={c.code} value={c.code}>{c.label}</option>; })}</select></Field>
      <Field label={category === 'other' ? 'Describe what happened' : 'Tell us more (optional)'}><textarea style={{ ...S.input, minHeight: 70 }} value={details} onChange={function (e) { setDetails(e.target.value); }} /></Field>
      <FilePicker label="Photos (optional)" purpose="dispute" max={6} paths={photos} onChange={setPhotos} />
      <Msg m={msg} />
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button style={S.btnDanger} disabled={busy || !category || (category === 'other' && !details.trim())} onClick={send}>Send report</button>
        <button style={S.btnGhost} onClick={function () { setOpen(false); }}>Close</button>
      </div>
    </div>
  );
}

// Shown to agents and providers whose typed name does not match their official (NIMC / CAC) record.
// They can correct the name, or replace a wrong NIN / RC number (which must be verified first).
// 'token' and 'nameOnly' are for agents awaiting approval (see PendingNameFix): name correction only, on a temporary sign-in.
export function IdentityFix({ onChanged, token, nameOnly }) {
  const { data, reload } = useLoad(function () { return idApi('/me', 'GET', null, token).catch(function () { return { checks: [] }; }); }, []);
  const [vals, setVals] = useState({});
  const [ids, setIds] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const bad = ((data && data.checks) || []).filter(function (c) { return c.name_match === 'partial' || c.name_match === 'mismatch'; });
  if (!bad.length) return null;
  function run(call, ok) {
    setBusy(true); setMsg(null);
    return call.then(function () { setMsg({ text: ok }); return reload(); }).then(function () { if (onChanged) onChanged(); })
      .catch(function (e) { setMsg({ err: true, text: e.message }); }).finally(function () { setBusy(false); });
  }
  return (
    <div style={{ ...S.card, borderColor: '#f59e0b', background: '#fffbeb' }}>
      <h3 style={S.h3}>⚠️ Your details do not match your official record</h3>
      <p style={S.muted}>We compare the name on your GetHome account with your NIN / CAC record. Fix it below so we can finish verifying you.</p>
      <Msg m={msg} />
      {bad.map(function (c) {
        const key = c.subject_type + c.subject_id + c.kind;
        const isNin = c.kind === 'nin';
        return (
          <div key={key} style={{ borderTop: '1px solid #fde68a', paddingTop: 10, marginTop: 10 }}>
            <div style={{ fontWeight: 800, color: NAVY, fontSize: '0.88rem' }}>{c.label}</div>
            <div style={{ fontSize: '0.82rem' }}>You entered: <strong>{c.your_value || '(empty)'}</strong></div>
            <div style={{ fontSize: '0.82rem' }}>Official record: <strong>{c.official_value}</strong></div>
            {c.review_status === 'correction_requested' && <div style={{ fontSize: '0.8rem', color: '#92400e', marginTop: 4 }}>GetHome asked you to fix this{c.note ? ': ' + c.note : '.'}</div>}
            <Field label={isNin ? 'Correct name (exactly as on your NIN)' : 'Correct name (exactly as on your CAC record)'}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input style={{ ...S.input, flex: 1, minWidth: 200 }} value={vals[key] === undefined ? (c.your_value || '') : vals[key]} onChange={function (e) { setVals({ ...vals, [key]: e.target.value }); }} />
                <button style={S.btn} disabled={busy || !(vals[key] || '').trim()} onClick={function () { run(idApi('/me/fix-name', 'POST', { subject_type: c.subject_type, subject_id: c.subject_id, kind: c.kind, name: vals[key] }, token), 'Name updated.'); }}>Update name</button>
              </div>
            </Field>
            {nameOnly ? <div style={S.muted}>If your {isNin ? 'NIN' : 'RC / BN number'} itself is wrong, contact gethome.realest@gmail.com.</div> : (
            <Field label={isNin ? 'Or the NIN is wrong? Enter the right NIN (it must be verified first)' : 'Or the RC / BN number is wrong? Enter the right one (verify it first)'}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input style={{ ...S.input, flex: 1, minWidth: 200 }} inputMode={isNin ? 'numeric' : 'text'} value={ids[key] || ''} onChange={function (e) { setIds({ ...ids, [key]: e.target.value }); }} />
                <button style={S.btnDark} disabled={busy || !(ids[key] || '').trim()} onClick={function () { run(idApi('/me/fix-id', 'POST', { subject_type: c.subject_type, subject_id: c.subject_id, kind: c.kind, number: ids[key] }, token), 'Number replaced.'); }}>Replace number</button>
              </div>
            </Field>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Complete Profile (approved agents): change your name / agency name. The server only accepts a name that matches NIMC / CAC.
export function ProfileName({ currentName, agencyName, isAgency, onChanged }) {
  const { data, reload } = useLoad(function () { return idApi('/me').catch(function () { return { checks: [] }; }); }, []);
  const [vals, setVals] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!data) return null;
  const checks = (data.checks || []).filter(function (c) { return c.subject_type === 'agent'; });
  // Agencies registered with a CAC record, and agents under GetHome Realestate's CAC (they carry the company name),
  // are never told we have no record.
  const hasRecord = isAgency || /get\s*home\s*real\s*estate/i.test((agencyName || '') + ' | ' + (currentName || ''));
  const label = { display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#374151', marginBottom: 4 };
  function save(c) {
    setBusy(true); setMsg(null);
    idApi('/me/fix-name', 'POST', { subject_type: c.subject_type, subject_id: c.subject_id, kind: c.kind, name: vals[c.kind] })
      .then(function () { setMsg({ text: 'Name updated.' }); setVals({}); return reload(); }).then(function () { if (onChanged) onChanged(); })
      .catch(function (e) { setMsg({ err: true, text: e.message }); }).finally(function () { setBusy(false); });
  }
  return (
    <div style={{ marginBottom: 16 }}>
      {!checks.length && (
        <div>
          <span style={label}>Name</span>
          <div style={{ fontWeight: 700, color: '#0a2240' }}>{currentName || '-'}</div>
          {!hasRecord && <div style={S.muted}>We have no NIN / CAC record to check a new name against. To change it, contact gethome.realest@gmail.com.</div>}
        </div>
      )}
      {checks.map(function (c) {
        const value = vals[c.kind] === undefined ? (c.your_value || '') : vals[c.kind];
        return (
          <div key={c.kind} style={{ marginBottom: 12 }}>
            <label style={label}>{c.kind === 'nin' ? 'Your name' : 'Agency name'}</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input style={{ flex: 1, minWidth: 200, padding: '11px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: 16, boxSizing: 'border-box' }} value={value} onChange={function (e) { setVals({ ...vals, [c.kind]: e.target.value }); }} />
              <button type="button" style={S.btn} disabled={busy || !value.trim() || value.trim() === (c.your_value || '')} onClick={function () { save(c); }}>Change name</button>
            </div>
            <div style={{ ...S.muted, marginTop: 4 }}>Must match your {c.kind === 'nin' ? 'NIN' : 'CAC'} record: <strong>{c.official_value}</strong></div>
          </div>
        );
      })}
      <Msg m={msg} />
    </div>
  );
}

export const HEAVY_LABELS = { generator: 'Generator', safe: 'Safe', piano: 'Piano', deep_freezer: 'Deep freezer', washing_machine: 'Washing machine', ac_unit: 'Air conditioner', gym_equipment: 'Gym equipment', large_wardrobe: 'Large wardrobe' };
export const CLEAN_LABELS = { deep_clean: 'Deep cleaning', inside_fridge: 'Inside the fridge', inside_oven: 'Inside the oven / cooker', windows: 'Windows and glass', laundry_ironing: 'Laundry and ironing', carpet_upholstery: 'Carpets and upholstery', balcony_outdoor: 'Balcony / outdoor area', post_construction: 'After building work', move_in_out: 'Move-in / move-out clean', bring_supplies: 'Provider brings supplies and equipment' };
export const FUM_LABELS = { outdoor_garden: 'Outdoor / garden area', roof_ceiling: 'Roof and ceiling', kitchen_deep: 'Kitchen deep treatment', follow_up_visit: 'Follow-up visit', rodent_proofing: 'Rodent proofing', termite_treatment: 'Termite treatment' };
export const MOVE_EXTRA_LABELS = { electronics: 'Fridge / electronics handling', stairs: 'Stairs / no lift', heavy: 'Heavy items', loading_help: 'Loading & unloading', packing_help: 'Packing assistance' };
export const STYLE_TAG = '.gs select{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%230f172a%27 stroke-width=%273%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E") !important;background-repeat:no-repeat !important;background-position:right 12px center !important;background-size:16px !important;padding-right:38px !important;text-overflow:ellipsis} .gs *{box-sizing:border-box} .gs button:disabled{opacity:.55;cursor:not-allowed} .gs button{cursor:pointer;transition:filter .15s,transform .1s,box-shadow .15s} .gs button:not(:disabled):hover{filter:brightness(.92)} .gs button:not(:disabled):active{transform:scale(.97)} .gs a{cursor:pointer} .gs input:focus,.gs select:focus,.gs textarea:focus{outline:none;border-color:#27ae60!important}';
