import { useEffect, useRef, useState } from 'react';
import { S, DARK, GREEN, GOLD, NAVY, api, fmtDate } from './shared';

// In-app notification bell for customers and providers. Polls the server, shows an unread badge and, if the person has
// allowed browser notifications, pops a notification for each new alert while GetHome is open.
// (Alerts while the app is fully closed need push infrastructure that this project does not have; email covers that.)
export default function NotificationBell({ onOpenBooking }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  const seen = useRef(null);
  const box = useRef(null);
  const btn = useRef(null);
  const [pos, setPos] = useState({ top: 60, left: 8, width: 340 });

  function load() {
    api('/notifications').then(function (list) {
      if (seen.current === null) seen.current = new Set(list.map(function (n) { return n.id; }));   // do not pop old alerts on first load
      else {
        list.forEach(function (n) {
          if (!seen.current.has(n.id)) {
            seen.current.add(n.id);
            if (!n.is_read && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              try { new Notification('GetHome: ' + n.title, { body: n.message || '', icon: '/favicon.ico' }); } catch (e) { /* some browsers need a service worker */ }
            }
          }
        });
      }
      setItems(list);
    }).catch(function () { /* not signed in or offline */ });
  }
  useEffect(function () { load(); const t = setInterval(load, 20000); return function () { clearInterval(t); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(function () {
    function away(e) { if (box.current && !box.current.contains(e.target)) setOpen(false); }
    document.addEventListener('mousedown', away);
    return function () { document.removeEventListener('mousedown', away); };
  }, []);

  const unread = items.filter(function (n) { return !n.is_read; }).length;
  // The page header clips anything that sticks out of it, so the list is placed on the screen itself.
  function place() {
    const r = btn.current ? btn.current.getBoundingClientRect() : { bottom: 56, right: window.innerWidth - 8 };
    const width = Math.min(360, window.innerWidth - 16);
    setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8)), width: width });
  }
  useEffect(function () {
    if (!open) return undefined;
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    return function () { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]);
  function toggle() {
    const next = !open;
    if (next) place();
    setOpen(next);
    if (next && unread) api('/notifications/read', 'POST', {}).then(function () { setTimeout(load, 1500); });
  }
  function enable() {
    if (typeof Notification === 'undefined') return;
    Notification.requestPermission().then(setPerm);
  }
  return (
    <div ref={box} style={{ position: 'relative', display: 'inline-block' }}>
      <button ref={btn} onClick={toggle} aria-label="Notifications" style={{ ...S.btn, background: 'rgba(255,255,255,.16)', padding: '10px 14px', position: 'relative' }}>
        🔔
        {unread > 0 && <span style={{ position: 'absolute', top: -6, right: -6, background: '#dc2626', color: '#fff', borderRadius: 10, fontSize: '0.66rem', fontWeight: 800, padding: '2px 6px', border: '2px solid ' + DARK }}>{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width, background: '#fff', borderRadius: 14, boxShadow: '0 12px 40px rgba(10,34,64,.3)', border: '1.5px solid #e2e8f0', zIndex: 100000, color: NAVY, textAlign: 'left' }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: '0.9rem' }}>Notifications</strong>
            {perm === 'default' && <button style={{ ...S.btnGhost, padding: '4px 10px', fontSize: '0.7rem' }} onClick={enable}>Turn on alerts</button>}
            {perm === 'granted' && <span style={{ fontSize: '0.68rem', color: GREEN, fontWeight: 700 }}>Alerts on</span>}
            {perm === 'denied' && <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>Alerts blocked in browser</span>}
          </div>
          <div style={{ maxHeight: 'min(420px, calc(100vh - ' + (pos.top + 24) + 'px))', overflowY: 'auto' }}>
            {items.length === 0 && <div style={{ padding: 16, ...S.muted }}>Nothing yet. Updates about your bookings appear here and by email.</div>}
            {items.map(function (n) {
              return (
                <div key={n.id} onClick={function () { if (n.booking_id && n.audience === 'customer' && onOpenBooking) { onOpenBooking(n.booking_id); setOpen(false); } }}
                  style={{ padding: '10px 14px', borderBottom: '1px solid #f8fafc', borderLeft: '4px solid ' + (n.is_read ? 'transparent' : GOLD), cursor: n.booking_id && n.audience === 'customer' ? 'pointer' : 'default', background: n.is_read ? '#fff' : '#fffdf5' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.82rem' }}>{n.title}</div>
                  <div style={{ fontSize: '0.78rem', color: '#475569' }}>{n.message}</div>
                  <div style={{ fontSize: '0.66rem', color: '#94a3b8', marginTop: 2 }}>{fmtDate(n.created_at)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
