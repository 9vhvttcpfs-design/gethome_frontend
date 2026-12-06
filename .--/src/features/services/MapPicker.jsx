import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { S, DARK, GREEN, api, useGeo } from './shared';

// Map with address search. The customer (or provider) searches an address, taps the map, drags the pin or uses their
// current location. Calls onPick({ lat, lng, address, city, state }). Search goes through the GetHome backend
// (OpenStreetMap data); tiles come from OpenStreetMap, attribution is shown on the map as required.
const pin = L.divIcon({
  className: '',
  html: '<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;background:' + GREEN + ';border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);transform:rotate(-45deg);margin:-26px 0 0 -13px"></div>',
  iconSize: [0, 0],
});

export default function MapPicker({ label, value, onPick, height, placeholder }) {
  const box = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const geo = useGeo();

  function place(lat, lng, zoom) {
    if (!map.current) return;
    if (!marker.current) {
      marker.current = L.marker([lat, lng], { icon: pin, draggable: true }).addTo(map.current);
      marker.current.on('dragend', function () { const p = marker.current.getLatLng(); resolve(p.lat, p.lng); });
    } else marker.current.setLatLng([lat, lng]);
    map.current.setView([lat, lng], zoom || Math.max(map.current.getZoom(), 15));
  }
  // Tapping the map or moving the pin looks up the address for that spot.
  function resolve(lat, lng) {
    place(lat, lng);
    setErr('');
    api('/reverse?lat=' + lat + '&lng=' + lng).then(function (r) { pickRef.current({ lat: lat, lng: lng, address: r.label || '', city: r.city || '', state: r.state || '', area: r.area || '' }); })
      .catch(function () { pickRef.current({ lat: lat, lng: lng, address: '', city: '', state: '', area: '' }); });
  }

  useEffect(function () {
    const start = value && value.lat !== null && value.lat !== undefined ? [value.lat, value.lng] : [9.0765, 7.3986];   // Abuja
    map.current = L.map(box.current, { scrollWheelZoom: false, zoomControl: true }).setView(start, value && value.lat ? 15 : 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map.current);
    if (value && value.lat !== null && value.lat !== undefined) place(value.lat, value.lng, 15);
    map.current.on('click', function (e) { resolve(e.latlng.lat, e.latlng.lng); });
    const t = setTimeout(function () { if (map.current) map.current.invalidateSize(); }, 250);
    return function () { clearTimeout(t); if (map.current) { map.current.remove(); map.current = null; marker.current = null; } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function search(e) {
    if (e) e.preventDefault();
    if (q.trim().length < 3) { setErr('Type at least 3 characters'); return; }
    setBusy(true); setErr(''); setResults([]);
    api('/geocode?q=' + encodeURIComponent(q.trim())).then(function (r) { setResults(r); if (!r.length) setErr('No match. Try a nearby landmark or area name, or tap the map.'); })
      .catch(function (x) { setErr(x.message); }).finally(function () { setBusy(false); });
  }
  function choose(r) {
    setResults([]); setQ(r.label);
    place(r.lat, r.lng, 16);
    pickRef.current({ lat: r.lat, lng: r.lng, address: r.label, city: r.city, state: r.state, area: r.area || '' });
  }
  return (
    <div style={{ marginTop: 6 }}>
      {label && <label style={S.label}>{label}</label>}
      <div style={{ display: 'flex', gap: 6 }}>
        <input style={S.input} value={q} onChange={function (e) { setQ(e.target.value); }} onKeyDown={function (e) { if (e.key === 'Enter') search(e); }} placeholder={placeholder || 'Search an address, estate or landmark'} />
        <button type="button" style={{ ...S.btnDark, whiteSpace: 'nowrap' }} disabled={busy} onClick={search}>{busy ? '…' : 'Search'}</button>
      </div>
      {results.length > 0 && (
        <div style={{ border: '1.5px solid #e2e8f0', borderRadius: 10, marginTop: 4, background: '#fff', maxHeight: 200, overflowY: 'auto' }}>
          {results.map(function (r, i) {
            return <div key={i} onClick={function () { choose(r); }} style={{ padding: '9px 12px', fontSize: '0.8rem', cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }}>📍 {r.label}</div>;
          })}
        </div>
      )}
      {(err || geo.err) && <div style={{ color: '#b91c1c', fontSize: '0.76rem', marginTop: 4 }}>{err || geo.err}</div>}
      <div ref={box} style={{ height: height || 260, borderRadius: 12, marginTop: 8, border: '1.5px solid #e2e8f0', zIndex: 0 }} />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
        <button type="button" style={S.btnGhost} disabled={geo.busy} onClick={function () { geo.get(function (lat, lng) { resolve(lat, lng); }); }}>📍 Use my current location</button>
        <span style={{ ...S.muted, fontSize: '0.74rem' }}>{value && value.lat !== null && value.lat !== undefined ? <strong style={{ color: DARK }}>Pin set. Drag it to adjust.</strong> : 'Search, tap the map, or use your location to drop a pin.'}</span>
      </div>
    </div>
  );
}
