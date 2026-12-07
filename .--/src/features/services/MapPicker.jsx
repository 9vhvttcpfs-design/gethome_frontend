import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { S, DARK, GREEN, api, useGeo, LocationHelp } from './shared';

// Map with address search. The customer (or provider) searches an address, taps the map, drags the pin or uses their
// current location. Calls onPick({ lat, lng, address, city, state }). Search goes through the GetHome backend
// (OpenStreetMap data); tiles come from OpenStreetMap, attribution is shown on the map as required.
// A clear teardrop pin with a white centre and a soft ground shadow, anchored at its tip.
const pin = L.divIcon({
  className: 'gs-pin',
  html: '<svg width="40" height="52" viewBox="0 0 40 52" xmlns="http://www.w3.org/2000/svg"><ellipse cx="20" cy="49" rx="9" ry="3" fill="rgba(0,0,0,.28)"/><path d="M20 2C10.6 2 3 9.4 3 18.6 3 31 20 48 20 48s17-17 17-29.4C37 9.4 29.4 2 20 2z" fill="' + GREEN + '" stroke="#fff" stroke-width="3"/><circle cx="20" cy="18.5" r="6.5" fill="#fff"/></svg>',
  iconSize: [40, 52],
  iconAnchor: [20, 48],
});
const MAP_CSS = '.gs-pin{filter:drop-shadow(0 3px 4px rgba(0,0,0,.25));animation:gs-drop .35s ease-out}@keyframes gs-drop{from{transform:translateY(-14px);opacity:0}to{transform:none;opacity:1}}'
  + '.gs-map .leaflet-control-zoom{border:none!important;box-shadow:0 2px 8px rgba(0,0,0,.25)!important;border-radius:10px;overflow:hidden}'
  + '.gs-map .leaflet-control-zoom a{width:34px;height:34px;line-height:34px;font-size:18px;color:#0f172a}'
  + '.gs-map .leaflet-control-attribution{font-size:10px;background:rgba(255,255,255,.8)}'
  + '.gs-res:hover{background:#f0fdf4}';

export default function MapPicker({ label, value, onPick, height, placeholder, center, country }) {
  const box = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [picked, setPicked] = useState('');
  const [satellite, setSatellite] = useState(false);
  const layers = useRef({});
  const chosen = useRef('');
  const accuracy = useRef(null);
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
    setPicked('Finding the address…');
    api('/reverse?lat=' + lat + '&lng=' + lng).then(function (r) { setPicked(r.label || 'Pin placed. Add the address below.'); pickRef.current({ lat: lat, lng: lng, address: r.label || '', city: r.city || '', state: r.state || '', area: r.area || '' }); })
      .catch(function () { setPicked('Pin placed. Add the address below.'); pickRef.current({ lat: lat, lng: lng, address: '', city: '', state: '', area: '' }); });
  }

  useEffect(function () {
    const start = value && value.lat !== null && value.lat !== undefined ? [value.lat, value.lng] : [9.0765, 7.3986];   // Abuja
    map.current = L.map(box.current, { scrollWheelZoom: false, zoomControl: true }).setView(start, value && value.lat ? 15 : 11);
    // The original OpenStreetMap map. detectRetina loads the next zoom level's tiles on sharp (HD) screens so streets and names stay crisp.
    // If OpenStreetMap ever refuses to load inside the app, switch to Esri's keyless street map.
    const osm = { maxZoom: 19, maxNativeZoom: 19, detectRetina: true, crossOrigin: true, attribution: '&copy; OpenStreetMap contributors' };
    layers.current.street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', osm).addTo(map.current);
    let fellBack = false;
    layers.current.street.on('tileerror', function () {
      if (fellBack || !map.current) return;
      fellBack = true;
      map.current.removeLayer(layers.current.street);
      layers.current.street = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, detectRetina: true, attribution: 'Map &copy; Esri, HERE, Garmin, OpenStreetMap contributors' }).addTo(map.current);
    });
    layers.current.sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, detectRetina: true, attribution: 'Imagery &copy; Esri' });
    L.control.scale({ imperial: false }).addTo(map.current);
    if (value && value.lat !== null && value.lat !== undefined) place(value.lat, value.lng, 15);
    map.current.on('click', function (e) { resolve(e.latlng.lat, e.latlng.lng); });
    const t = setTimeout(function () { if (map.current) map.current.invalidateSize(); }, 250);
    return function () { clearTimeout(t); if (map.current) { map.current.remove(); map.current = null; marker.current = null; accuracy.current = null; } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Choosing a state (or city) moves the map there, until a pin has been dropped.
  const cLat = center ? center[0] : null, cLng = center ? center[1] : null;
  useEffect(function () {
    if (!map.current || cLat === null || (value && value.lat !== null && value.lat !== undefined)) return;
    map.current.flyTo([cLat, cLng], 11, { duration: 0.8 });
  }, [cLat, cLng]); // eslint-disable-line react-hooks/exhaustive-deps

  function mapType(sat) {
    setSatellite(sat);
    if (!map.current) return;
    if (sat) { layers.current.sat.addTo(map.current); map.current.removeLayer(layers.current.street); } else { layers.current.street.addTo(map.current); map.current.removeLayer(layers.current.sat); }
  }
  function locate() {
    geo.get(function (lat, lng, acc) {
      if (map.current && acc) {
        if (accuracy.current) map.current.removeLayer(accuracy.current);
        accuracy.current = L.circle([lat, lng], { radius: Math.min(acc, 2000), color: '#2563eb', weight: 1, fillOpacity: 0.12 }).addTo(map.current);
      }
      resolve(lat, lng);
    });
  }
  // Suggestions appear as you type, no need to press Search.
  useEffect(function () {
    if (q.trim().length < 3 || q === chosen.current) return undefined;
    const t = setTimeout(function () { search(); }, 700);
    return function () { clearTimeout(t); };
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  function search(e) {
    if (e) e.preventDefault();
    if (q.trim().length < 3) { setErr('Type at least 3 characters'); return; }
    setBusy(true); setErr(''); setResults([]);
    api('/geocode?q=' + encodeURIComponent(q.trim()) + (country ? '&country=' + country.toLowerCase() : '')).then(function (r) { setResults(r); if (!r.length) setErr('No match. Try a nearby landmark or area name, or tap the map.'); })
      .catch(function (x) { setErr(x.message); }).finally(function () { setBusy(false); });
  }
  function choose(r) {
    chosen.current = r.label; setResults([]); setQ(r.label); setPicked(r.label);
    place(r.lat, r.lng, 16);
    pickRef.current({ lat: r.lat, lng: r.lng, address: r.label, city: r.city, state: r.state, area: r.area || '' });
  }
  return (
    <div className="gs-map" style={{ marginTop: 6 }}>
      <style>{MAP_CSS}</style>
      {label && <label style={{ ...S.label, fontWeight: 700 }}>{label}</label>}
      <div style={{ display: 'flex', gap: 6 }}>
        <input style={{ ...S.input, borderRadius: 12, paddingLeft: 12 }} value={q} onChange={function (e) { setQ(e.target.value); }} onKeyDown={function (e) { if (e.key === 'Enter') search(e); }} placeholder={placeholder || 'Search an address, estate or landmark'} />
        <button type="button" style={{ ...S.btnDark, whiteSpace: 'nowrap' }} disabled={busy} onClick={search}>{busy ? '…' : 'Search'}</button>
      </div>
      {results.length > 0 && (
        <div style={{ border: '1.5px solid #e2e8f0', borderRadius: 12, marginTop: 4, background: '#fff', maxHeight: 220, overflowY: 'auto', boxShadow: '0 6px 18px rgba(15,23,42,.12)' }}>
          {results.map(function (r, i) {
            return <div key={i} className="gs-res" onClick={function () { choose(r); }} style={{ padding: '10px 12px', fontSize: '0.82rem', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', lineHeight: 1.35 }}>📍 {r.label}</div>;
          })}
        </div>
      )}
      {(err || geo.err) && <div style={{ color: '#b91c1c', fontSize: '0.76rem', marginTop: 4 }}>{err || geo.err}</div>}
      {geo.denied && <LocationHelp onRetry={locate} />}
      <div style={{ position: 'relative', marginTop: 8 }}>
        <div ref={box} style={{ height: height || 320, borderRadius: 16, border: '1.5px solid #e2e8f0', boxShadow: '0 4px 14px rgba(15,23,42,.1)', zIndex: 0 }} />
        <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 500, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <button type="button" onClick={locate} disabled={geo.busy} style={{ ...S.btn, padding: '8px 12px', fontSize: '0.78rem', boxShadow: '0 2px 8px rgba(0,0,0,.3)' }}>{geo.busy ? 'Locating…' : '📍 My location'}</button>
          <button type="button" onClick={function () { mapType(!satellite); }} style={{ ...S.btnGhost, padding: '6px 10px', fontSize: '0.74rem', boxShadow: '0 2px 8px rgba(0,0,0,.25)' }}>{satellite ? '🗺️ Map' : '🛰️ Satellite'}</button>
        </div>
      </div>
      {value && value.lat !== null && value.lat !== undefined
        ? <div style={{ marginTop: 6, padding: '8px 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, fontSize: '0.8rem', color: '#166534' }}><strong>📍 Pin set.</strong> {picked ? picked + ' ' : ''}<span style={{ color: '#64748b' }}>Drag the pin or tap the map to adjust.</span></div>
        : <div style={{ ...S.muted, fontSize: '0.76rem', marginTop: 6 }}>Search an address, tap the map, or press "My location" to drop a pin.</div>}
    </div>
  );
}
