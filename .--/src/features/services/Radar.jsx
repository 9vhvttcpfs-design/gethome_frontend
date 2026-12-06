import { useEffect, useState } from 'react';
import { S, DARK, GREEN, GOLD, NAVY, CAT, api, useGeo } from './shared';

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

export function RadarView({ providers, radius, scanning, size, label }) {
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
            <div key={i} className="gs-blip" style={{ position: 'absolute', left: x - 6, top: y - 6, width: 12, height: 12, animationDelay: (i * 0.12) + 's' }} title={p.name + ' · ' + p.distance_km + ' km'}>
              <div className="gs-blip-ping" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#4ade80', animationDelay: (i * 0.3) + 's' }} />
              <div style={{ position: 'absolute', inset: 1, borderRadius: '50%', background: '#4ade80', border: '2px solid #fff' }} />
            </div>
          );
        })}
      </div>
      {label && <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, textAlign: 'center', color: DARK, fontSize: '0.8rem', fontWeight: 800, letterSpacing: 0.5, marginTop: 10 }}>{scanning ? 'Scanning…' : label}</div>}
    </div>
  );
}

// Loads real nearby providers for a point and shows them on the radar, with a list underneath.
export function NearbyRadar({ category, lat, lng, title, refreshMs }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [scanning, setScanning] = useState(true);
  useEffect(function () {
    if (lat === null || lat === undefined || !category) return undefined;
    let alive = true;
    function load() {
      setScanning(true);
      api('/nearby?category=' + category + '&lat=' + lat + '&lng=' + lng).then(function (d) { if (alive) { setData(d); setErr(''); } })
        .catch(function (e) { if (alive) setErr(e.message); }).finally(function () { if (alive) setTimeout(function () { setScanning(false); }, 900); });
    }
    load();
    const t = refreshMs ? setInterval(load, refreshMs) : null;
    return function () { alive = false; if (t) clearInterval(t); };
  }, [category, lat, lng, refreshMs]);
  const word = category === 'moving' ? 'mover' : category === 'cleaning' ? 'cleaner' : 'fumigator';
  const radius = data ? data.radius_km : 20;
  return (
    <div>
      {title && <h3 style={{ ...S.h3, textAlign: 'center' }}>{title}</h3>}
      <RadarView providers={data ? data.providers : []} radius={radius} scanning={scanning} label={data ? data.count + ' ' + word + (data.count === 1 ? '' : 's') + ' within ' + radius + ' km' : ''} />
      {err && <div style={{ color: '#b91c1c', fontSize: '0.78rem', textAlign: 'center', marginTop: 8 }}>{err}</div>}
      {data && !scanning && data.count === 0 && <p style={{ ...S.muted, textAlign: 'center', marginTop: 10 }}>No {word}s are online near this spot right now. You can still book. We will keep looking and widen the search, or you can request quotations.</p>}
      {data && data.count > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 }}>
          {data.providers.slice(0, 8).map(function (p, i) {
            return <span key={i} style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 20, padding: '5px 12px', fontSize: '0.76rem', color: DARK, fontWeight: 700 }}>{p.name} · {p.distance_km} km · {p.rating_count ? '★ ' + Number(p.rating_avg).toFixed(1) : 'New'}</span>;
          })}
        </div>
      )}
    </div>
  );
}

// Home-page card: pick a service, share your location, watch the radar find providers around you.
export default function RadarFinder({ onBook }) {
  const [category, setCategory] = useState('cleaning');
  const [pos, setPos] = useState(null);
  const geo = useGeo();
  return (
    <div style={{ ...S.card, marginTop: 14, borderColor: GREEN + '88' }}>
      <h3 style={S.h3}>Who is available near you right now?</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {Object.keys(CAT).map(function (k) {
          return <button key={k} style={{ ...S.btnGhost, borderColor: k === category ? DARK : '#e2e8f0', background: k === category ? '#f0fdf4' : '#fff' }} onClick={function () { setCategory(k); }}>{CAT[k].icon} {CAT[k].name}</button>;
        })}
      </div>
      {!pos ? (
        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <RadarView providers={[]} radius={20} scanning={false} label="Tap below to scan" />
          <button style={{ ...S.btn, marginTop: 14 }} disabled={geo.busy} onClick={function () { geo.get(function (lat, lng) { setPos({ lat: lat, lng: lng }); }); }}>{geo.busy ? 'Locating you…' : '📡 Scan around me'}</button>
          {geo.err && <div style={{ color: '#b91c1c', fontSize: '0.78rem', marginTop: 8 }}>{geo.err}</div>}
          <p style={{ ...S.muted, marginTop: 8 }}>Uses your phone's location only to count available providers. Nothing is saved.</p>
        </div>
      ) : (
        <div>
          <NearbyRadar category={category} lat={pos.lat} lng={pos.lng} refreshMs={20000} />
          <div style={{ textAlign: 'center', marginTop: 14 }}><button style={S.btn} onClick={function () { onBook(category); }}>Book {CAT[category].name}</button></div>
        </div>
      )}
    </div>
  );
}
export { NAVY };
