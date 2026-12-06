import { useState, useEffect, useCallback } from 'react';
import { countryOfState } from './nigeria';

// GetHome Services - shared helpers, brand tokens and small UI pieces.
export const API = import.meta.env.VITE_API_URL || 'https://gethome-backend-7ocr.onrender.com';
export const DARK = '#14532d', GREEN = '#27ae60', GOLD = '#c9a227', NAVY = '#0a2240';

export const S = {
  card: { backgroundColor: '#fff', borderRadius: 14, border: '1.5px solid #e2e8f0', boxShadow: '0 2px 12px rgba(10,34,64,0.05)', padding: 16, marginBottom: 12 },
  input: { padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: '0.88rem', width: '100%', boxSizing: 'border-box', background: '#fff', fontFamily: 'inherit' },
  label: { display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#475569', margin: '10px 0 4px' },
  btn: { padding: '10px 18px', border: 'none', borderRadius: 10, background: GREEN, color: '#fff', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' },
  btnDark: { padding: '10px 18px', border: 'none', borderRadius: 10, background: DARK, color: '#fff', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' },
  btnGhost: { padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', color: '#334155', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' },
  btnDanger: { padding: '9px 14px', border: 'none', borderRadius: 10, background: '#dc2626', color: '#fff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' },
  grid: function (min) { return { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(' + (min || 220) + 'px,1fr))', gap: 10 }; },
  h2: { color: DARK, fontSize: '1.2rem', fontWeight: 800, margin: '0 0 6px', letterSpacing: '-0.3px' },
  h3: { color: NAVY, fontSize: '0.98rem', fontWeight: 800, margin: '0 0 8px' },
  muted: { color: '#64748b', fontSize: '0.82rem' },
};

export const CAT = {
  moving: { name: 'Moving & Relocation', icon: '🚚', blurb: 'Trucks and professional movers, matched to the size of your move.' },
  cleaning: { name: 'Cleaning Services', icon: '🧹', blurb: 'Home, office and post-construction cleaning by verified cleaners.' },
  fumigation: { name: 'Fumigation Services', icon: '🛡️', blurb: 'Pest control by qualified, permitted fumigators.' },
};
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
  const get = function (cb) {
    if (!navigator.geolocation) { setErr('Location is not available on this device. Search for the address instead.'); return; }
    setBusy(true); setErr('');
    const done = function (p) { setBusy(false); cb(Math.round(p.coords.latitude * 1e6) / 1e6, Math.round(p.coords.longitude * 1e6) / 1e6, p.coords.accuracy); };
    const fail = function (e) {
      setBusy(false);
      if (e && e.code === 1) setErr('Location is switched off for GetHome. Allow location for this app or site in your phone or browser settings, then try again. Or search for the address.');
      else if (e && e.code === 3) setErr('Finding your location took too long. Check that GPS or Wi-Fi is on and try again, or search for the address.');
      else setErr('Could not find your location. Turn on your phone location, or search for the address.');
    };
    navigator.geolocation.getCurrentPosition(done, function (e1) {
      if (e1 && e1.code === 1) { fail(e1); return; }
      navigator.geolocation.getCurrentPosition(done, fail, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 });
  };
  return { busy: busy, err: err, get: get };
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
export const HEAVY_LABELS = { generator: 'Generator', safe: 'Safe', piano: 'Piano', deep_freezer: 'Deep freezer', washing_machine: 'Washing machine', ac_unit: 'Air conditioner', gym_equipment: 'Gym equipment', large_wardrobe: 'Large wardrobe' };
export const CLEAN_LABELS = { deep_clean: 'Deep cleaning', inside_fridge: 'Inside the fridge', inside_oven: 'Inside the oven / cooker', windows: 'Windows and glass', laundry_ironing: 'Laundry and ironing', carpet_upholstery: 'Carpets and upholstery', balcony_outdoor: 'Balcony / outdoor area', post_construction: 'After building work', move_in_out: 'Move-in / move-out clean', bring_supplies: 'Provider brings supplies and equipment' };
export const FUM_LABELS = { outdoor_garden: 'Outdoor / garden area', roof_ceiling: 'Roof and ceiling', kitchen_deep: 'Kitchen deep treatment', follow_up_visit: 'Follow-up visit', rodent_proofing: 'Rodent proofing', termite_treatment: 'Termite treatment' };
export const MOVE_EXTRA_LABELS = { electronics: 'Fridge / electronics handling', stairs: 'Stairs / no lift', heavy: 'Heavy items', loading_help: 'Loading & unloading', packing_help: 'Packing assistance' };
export const STYLE_TAG = '.gs *{box-sizing:border-box} .gs button:disabled{opacity:.55;cursor:not-allowed} .gs button{cursor:pointer;transition:filter .15s,transform .1s,box-shadow .15s} .gs button:not(:disabled):hover{filter:brightness(.92)} .gs button:not(:disabled):active{transform:scale(.97)} .gs a{cursor:pointer} .gs input:focus,.gs select:focus,.gs textarea:focus{outline:none;border-color:#27ae60!important}';
