// "Get the app" button for the website, and the update prompt inside the Android and iPhone apps.
import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

const API = import.meta.env.VITE_API_URL || 'https://gethome-backend-7ocr.onrender.com';
const STORES = {
  android: { name: 'Google Play', url: 'https://play.google.com/store/apps/details?id=online.trygethome.app' },
  ios: { name: 'App Store', url: 'https://apps.apple.com/ng/app/gethome-realestate/id6813032600' },
};
const LATER_KEY = 'gh_update_later';
// The version of the installed app, taken from the Android and iOS project files when it is built.
const BUILT = {
  android: typeof __ANDROID_VERSION__ === 'string' ? __ANDROID_VERSION__ : '',
  ios: typeof __IOS_VERSION__ === 'string' ? __IOS_VERSION__ : '',
};

function older(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0; }
  return false;
}

function phonePlatform() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return null;
}

const buttonStyle = { padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(34,197,94,0.5)', backgroundColor: 'rgba(34,197,94,0.15)', color: '#86efac', fontSize: '0.76rem', cursor: 'pointer', fontWeight: 700, whiteSpace: 'nowrap', textDecoration: 'none', fontFamily: "'Inter', sans-serif" };

// Website only: someone inside the app already has it.
export function DownloadApp() {
  const [open, setOpen] = useState(false);
  if (Capacitor.isNativePlatform()) return null;
  const platform = phonePlatform();
  if (platform) return <a href={STORES[platform].url} target="_blank" rel="noopener noreferrer" style={buttonStyle}>Get App</a>;
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} style={buttonStyle}>Download App</button>
      {open && (
        <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, backgroundColor: '#fff', borderRadius: '10px', boxShadow: '0 8px 24px rgba(10,34,64,0.25)', padding: '6px', zIndex: 1000, minWidth: '170px' }}>
          {Object.keys(STORES).map((k) => (
            <a key={k} href={STORES[k].url} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} style={{ display: 'block', padding: '10px 12px', color: '#0a2240', fontWeight: 600, fontSize: '0.82rem', textDecoration: 'none' }}>{STORES[k].name}</a>
          ))}
        </div>
      )}
    </div>
  );
}

function readLater() {
  try { return localStorage.getItem(LATER_KEY); } catch { return null; }
}

// Native apps only. If the server cannot be reached, nothing is shown and the app works as usual.
export function UpdatePrompt() {
  const [update, setUpdate] = useState(null);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const platform = Capacitor.getPlatform();
    const current = BUILT[platform];
    if (!current) return;
    fetch(API + '/api/app-version')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const v = d && d[platform];
        if (!v || !v.latest || !older(current, v.latest)) return;
        const required = !!v.minimum && older(current, v.minimum);
        if (!required && readLater() === v.latest) return;
        setUpdate({ required, latest: v.latest, url: STORES[platform].url, notes: d.notes });
      })
      .catch(() => {});
  }, []);
  if (!update) return null;
  const later = () => {
    try { localStorage.setItem(LATER_KEY, update.latest); } catch { /* asked again next time */ }
    setUpdate(null);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="App update" style={{ position: 'fixed', inset: 0, zIndex: 100000, backgroundColor: 'rgba(10,34,64,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', maxWidth: '340px', width: '100%', textAlign: 'center', fontFamily: "'Inter', sans-serif" }}>
        <h2 style={{ margin: '0 0 8px', color: '#0a2240', fontSize: '1.15rem' }}>Update available</h2>
        <p style={{ margin: '0 0 16px', color: '#475569', fontSize: '0.88rem', lineHeight: 1.5 }}>
          {update.required ? 'Please update GetHome to continue.' : 'A newer version of GetHome is ready.'}
          {update.notes ? ' ' + update.notes : ''}
        </p>
        <button type="button" onClick={() => window.open(update.url, '_blank')} style={{ width: '100%', padding: '13px', border: 'none', borderRadius: '10px', backgroundColor: '#22c55e', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Update</button>
        {!update.required && <button type="button" onClick={later} style={{ width: '100%', padding: '11px', marginTop: '8px', border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer' }}>Later</button>}
      </div>
    </div>
  );
}
