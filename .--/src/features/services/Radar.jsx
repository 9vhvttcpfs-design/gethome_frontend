import { useEffect, useRef, useState } from 'react';
import { S, DARK, GREEN, GOLD, NAVY, CAT, api, useGeo, Field, LocationHelp } from './shared';
import LocationFields from './LocationFields';
import { canonicalState, STATE_CENTERS, countryOfState } from './nigeria';

// Animated GPS radar. The sweep and pulsing rings are decoration; the dots are REAL, currently-online verified providers
// whose coverage reaches the point, placed by their true approximate distance and compass direction (north is up).
// Exact provider coordinates are never sent to the browser.
const CSS = `
@keyframes gsSweep{to{transform:rotate(360deg)}}
@keyframes gsPing{0%{transform:scale(1);opacity:.9}100%{transform:scale(3.2);opacity:0}}
@keyframes gsPulse{0%{transform:scale(.2);opacity:.5}100%{transform:scale(1);opacity:0}}
@keyframes gsIn{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}
.gs-radar-sweep{animation:gsSweep 3.2s linear infinite}
.gs-radar-pulse{animation:gsPulse 3.2s ease-out infinite}
.gs-blip{animation:gsIn .5s ease-out both}
.gs-blip-ping{animation:gsPing 2.4s ease-out infinite}
@media (prefers-reduced-motion:reduce){.gs-radar-sweep,.gs-radar-pulse,.gs-blip-ping{animation:none}}
`;

// What each provider looks like on the radar, by service.
const BLIP = { moving: '🚚', cleaning: '🧹', fumigation: '🐜', interior_decor: '🛋️', security_systems: '📹', solar: '☀️' };

export function RadarView({ providers, radius, scanning, size, label, category }) {
  const emoji = BLIP[category] || null;
  const sz = size || 300, c = sz / 2, R = c - 14;
  const rings = [0.25, 0.5, 0.75, 1];
  return (
    <div style={{ position: 'relative', width: sz, height: sz, maxWidth: '100%', margin: '0 auto ' + (label ? '36px' : '0') }}>
      <style>{CSS}</style>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle,#0f3d24 0%,#082a18 70%,#06210f 100%)', boxShadow: '0 0 0 4px #14532d33, 0 10px 30px rgba(8,42,24,.35)', overflow: 'hidden' }}>
        <svg width="100%" height="100%" viewBox={'0 0 ' + sz + ' ' + sz} style={{ position: 'absolute', inset: 0 }}>
          {rings.map(function (f) { return <circle key={f} cx={c} cy={c} r={R * f} fill="none" stroke="#27ae60" strokeOpacity={f === 1 ? 0.55 : 0.28} strokeWidth="1" strokeDasharray={f === 1 ? '' : '3 4'} />; })}
          <line x1={c} y1={c - R} x2={c} y2={c + R} stroke="#27ae60" strokeOpacity=".22" /><line x1={c - R} y1={c} x2={c + R} y2={c} stroke="#27ae60" strokeOpacity=".22" />
          <text x={c} y={11} textAnchor="middle" fontSize="9" fill="#86efac" opacity=".8">N</text>
          {rings.map(function (f) { return <text key={'t' + f} x={c + 3} y={c - R * f + 10} fontSize="8" fill="#86efac" opacity=".7">{Math.round(radius * f * 10) / 10} km</text>; })}
        </svg>
        <div className="gs-radar-pulse" style={{ position: 'absolute', left: c - R, top: c - R, width: R * 2, height: R * 2, borderRadius: '50%', border: '2px solid #4ade80' }} />
        <div className="gs-radar-sweep" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 0deg, rgba(74,222,128,0) 0deg, rgba(74,222,128,0) 270deg, rgba(74,222,128,.55) 360deg)' }} />
        <div style={{ position: 'absolute', left: c - 7, top: c - 7, width: 14, height: 14, borderRadius: '50%', background: GOLD, border: '2px solid #fff', boxShadow: '0 0 10px ' + GOLD }} title="You" />
        {providers.map(function (p, i) {
          const r = Math.max(10, (Math.min(p.distance_km, radius) / radius) * R), a = (p.bearing * Math.PI) / 180;
          const x = c + r * Math.sin(a), y = c - r * Math.cos(a);
          return (
            <div key={i} className="gs-blip" style={{ position: 'absolute', left: x - (emoji ? 14 : 6), top: y - (emoji ? 14 : 6), width: emoji ? 28 : 12, height: emoji ? 28 : 12, animationDelay: (i * 0.12) + 's' }} title={p.name + ' · ' + p.distance_km + ' km'}>
              <div className="gs-blip-ping" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#4ade80', animationDelay: (i * 0.3) + 's' }} />
              {emoji
                ? <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#fff', border: '2px solid #4ade80', boxShadow: '0 2px 6px rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, lineHeight: 1 }}>{emoji}</div>
                : <div style={{ position: 'absolute', inset: 1, borderRadius: '50%', background: '#4ade80', border: '2px solid #fff' }} />}
            </div>
          );
        })}
      </div>
      {label && <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, textAlign: 'center', color: DARK, fontSize: '0.8rem', fontWeight: 800, letterSpacing: 0.5, marginTop: 10 }}>{scanning ? 'Scanning…' : label}</div>}
    </div>
  );
}

// Loads real nearby providers for a point and shows them on the radar, with a list underneath.
export function NearbyRadar({ category, lat, lng, state, title, refreshMs, onPick }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [scanning, setScanning] = useState(true);
  useEffect(function () {
    if (lat === null || lat === undefined || !category) return undefined;
    let alive = true;
    function load() {
      setScanning(true);
      api('/nearby?category=' + category + '&lat=' + lat + '&lng=' + lng + (state ? '&state=' + encodeURIComponent(state) : '')).then(function (d) { if (alive) { setData(d); setErr(''); } })
        .catch(function (e) { if (alive) setErr(e.message); }).finally(function () { if (alive) setTimeout(function () { setScanning(false); }, 900); });
    }
    load();
    const t = refreshMs ? setInterval(load, refreshMs) : null;
    return function () { alive = false; if (t) clearInterval(t); };
  }, [category, lat, lng, state, refreshMs]);
  const word = category === 'moving' ? 'mover' : category === 'cleaning' ? 'cleaner' : 'fumigator';
  const radius = data ? data.radius_km : 20;
  return (
    <div>
      {title && <h3 style={{ ...S.h3, textAlign: 'center' }}>{title}</h3>}
      <RadarView category={category} providers={data ? data.providers : []} radius={radius} scanning={scanning} label={data ? data.count + ' ' + word + (data.count === 1 ? '' : 's') + (data.providers.some(function (p) { return p.in_state_only; }) ? ' near you' : ' within ' + radius + ' km') : ''} />
      {err && <div style={{ color: '#b91c1c', fontSize: '0.78rem', textAlign: 'center', marginTop: 8 }}>{err}</div>}
      {data && !scanning && data.count === 0 && <p style={{ ...S.muted, textAlign: 'center', marginTop: 10 }}>No {word}s are online near this spot right now. You can still book. We will keep looking and widen the search, or you can request quotations.</p>}
      {data && data.count > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 }}>
          {onPick && <div style={{ width: '100%', textAlign: 'center', ...S.muted }}>Tap a provider to see their price and book them.</div>}
          {data.providers.slice(0, 8).map(function (p, i) {
            const label = p.name + ' · ' + (p.in_state_only ? 'in your state' : p.distance_km + ' km') + ' · ' + (p.rating_count ? '★ ' + Number(p.rating_avg).toFixed(1) : 'New');
            const chip = { background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 20, padding: '5px 12px', fontSize: '0.76rem', color: DARK, fontWeight: 700, fontFamily: 'inherit' };
            return onPick && p.id
              ? <button type="button" key={i} onClick={function () { onPick(p); }} style={{ ...chip, cursor: 'pointer', borderColor: GREEN }} title="See this provider's price">{label} ›</button>
              : <span key={i} style={chip}>{label}</span>;
          })}
        </div>
      )}
    </div>
  );
}

// Home-page card: pick a service, share your location (or type it), watch the radar find providers around you, then
// go straight to the booking form with that location already filled in.
export default function RadarFinder({ onBook, first }) {
  const [category, setCategory] = useState('cleaning');
  const [pos, setPos] = useState(null);                 // { lat, lng, city, state, address }
  const [manual, setManual] = useState({ state: '', city: '', area: '' });
  const [showManual, setShowManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const geo = useGeo();
  const asked = useRef(false);

  // Fill in the city, state and address for a point, so the booking form is ready. Failing to look it up is fine.
  function describe(lat, lng) {
    return api('/reverse?lat=' + lat + '&lng=' + lng).then(function (r) { return { lat: lat, lng: lng, city: r.city || '', state: canonicalState(r.state) || r.state || '', address: r.label || '' }; })
      .catch(function () { return { lat: lat, lng: lng, city: '', state: '', address: '' }; });
  }
  function locateMe() {
    setErr('');
    geo.get(function (lat, lng) { setBusy(true); describe(lat, lng).then(setPos).finally(function () { setBusy(false); }); });
  }
  // Typed location: find the place on the map from the state, city and street or area. Falls back to the city, then the state.
  function useTyped() {
    if (!manual.state) { setErr('Choose a state first.'); return; }
    setErr(''); setBusy(true);
    const cc = countryOfState(manual.state) || 'NG';
    const tries = [[manual.area, manual.city, manual.state === 'FCT' ? 'Abuja' : manual.state].filter(Boolean).join(', '), [manual.city, manual.state === 'FCT' ? 'Abuja' : manual.state].filter(Boolean).join(', ')];
    const uniq = tries.filter(function (t, i) { return t.length >= 3 && tries.indexOf(t) === i; });
    (function next(i) {
      if (i >= uniq.length) {
        const c = STATE_CENTERS[manual.state];
        if (c) { setPos({ lat: c[0], lng: c[1], city: manual.city, state: manual.state, address: manual.area || '' }); setBusy(false); } else { setErr('We could not find that place. Try a nearby area or landmark.'); setBusy(false); }
        return;
      }
      api('/geocode?country=' + cc.toLowerCase() + '&q=' + encodeURIComponent(uniq[i] + (cc === 'GH' ? ', Ghana' : ', Nigeria'))).then(function (r) {
        if (r && r.length) setPos({ lat: r[0].lat, lng: r[0].lng, city: manual.city || r[0].city || '', state: manual.state, address: manual.area ? [manual.area, manual.city].filter(Boolean).join(', ') : (r[0].label || '') }), setBusy(false);
        else next(i + 1);
      }).catch(function (e) { setErr(e.message); setBusy(false); });
    })(0);
  }
  // Ask for location as soon as the page opens, so the phone shows its "Allow GetHome to access your location" prompt and the scan can finish.
  useEffect(function () {
    if (asked.current) return;
    asked.current = true;
    if (!navigator.geolocation) return;
    function go() { locateMe(); }
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (r) { if (r.state !== 'denied') go(); }).catch(go);
    } else go();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const here = pos ? [pos.city, pos.state === 'FCT' ? 'FCT' : pos.state].filter(Boolean).join(', ') : '';
  return (
    <div style={{ ...S.card, marginTop: first ? 0 : 14, borderColor: GREEN + '88' }}>
      <h3 style={S.h3}>Who is available near you right now?</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {Object.keys(CAT).map(function (k) {
          return <button key={k} style={{ ...S.btnGhost, borderColor: k === category ? DARK : '#e2e8f0', background: k === category ? '#f0fdf4' : '#fff' }} onClick={function () { setCategory(k); }}>{CAT[k].icon} {CAT[k].name}</button>;
        })}
      </div>
      {!pos ? (
        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <RadarView category={category} providers={[]} radius={20} scanning={busy} label="Tell us where you are" />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 14 }}>
            <button style={S.btn} disabled={geo.busy || busy} onClick={locateMe}>{geo.busy ? 'Locating you…' : '📡 Use my current location'}</button>
            <button style={S.btnGhost} onClick={function () { setShowManual(function (v) { return !v; }); }}>✍️ Enter location myself</button>
          </div>
          {geo.err && <div style={{ color: '#b91c1c', fontSize: '0.78rem', marginTop: 8 }}>{geo.denied ? 'Location is switched off for GetHome.' : geo.err} <strong>You can type your location below instead.</strong></div>}
          {geo.denied && <LocationHelp onRetry={locateMe} />}
          {(showManual || geo.err) && (
            <div style={{ textAlign: 'left', marginTop: 12, padding: 12, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12 }}>
              <div style={S.grid(200)}>
                <LocationFields state={manual.state} city={manual.city} onChange={function (v) { setManual(function (m) { return Object.assign({}, m, v); }); }} />
              </div>
              <Field label="Street, estate or area (optional)"><input style={S.input} value={manual.area} onChange={function (e) { setManual(function (m) { return Object.assign({}, m, { area: e.target.value }); }); }} placeholder="e.g. Gwarinpa, Lekki Phase 1, GRA" /></Field>
              <button style={{ ...S.btn, width: '100%' }} disabled={busy} onClick={useTyped}>{busy ? 'Finding…' : 'Show providers near this location'}</button>
            </div>
          )}
          {err && <div style={{ color: '#b91c1c', fontSize: '0.78rem', marginTop: 8 }}>{err}</div>}
          <p style={{ ...S.muted, marginTop: 8 }}>Your location is only used to count available providers and to fill in your booking. Nothing is saved until you book.</p>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8, padding: '8px 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, fontSize: '0.82rem' }}>
            <span>📍 <strong>{here || 'Your location'}</strong>{pos.address ? <span style={{ color: '#64748b' }}> · {pos.address.length > 60 ? pos.address.slice(0, 60) + '…' : pos.address}</span> : null}</span>
            <button style={{ ...S.btnGhost, padding: '4px 10px', fontSize: '0.74rem' }} onClick={function () { setPos(null); setErr(''); }}>Change</button>
          </div>
          <NearbyRadar category={category} lat={pos.lat} lng={pos.lng} state={pos.state} refreshMs={20000} onPick={function (p) { onBook(category, pos, p); }} />
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button style={{ ...S.btn, padding: '12px 22px' }} onClick={function () { onBook(category, pos); }}>See fees and book {CAT[category].name}</button>
            <div style={{ ...S.muted, marginTop: 6 }}>Your location is filled in for you. Add the date and details to see each provider's price.</div>
          </div>
        </div>
      )}
    </div>
  );
}
export { NAVY };
