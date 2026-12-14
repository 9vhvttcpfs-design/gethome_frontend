import { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { S, STYLE_TAG, IdentityFix, idApi } from './shared';

const EVENT = 'gethome-pending-name-fix';
export function offerPendingNameFix(email, password) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { email: email, password: password } }));
}

// An agent awaiting approval cannot sign in to the app, but may still need to correct a name that does not match NIMC / CAC.
// This shows only that card, using a separate sign-in kept in memory: nothing is stored and the app itself stays signed out.
export default function PendingNameFix() {
  const [session, setSession] = useState(null);   // { client, token }
  const [done, setDone] = useState(false);
  const client = useRef(null);
  useEffect(function () {
    if (!client.current) client.current = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'gh-name-fix' } });
    function open(e) {
      const c = client.current;
      c.auth.signInWithPassword(e.detail).then(function (r) {
        const token = r.data && r.data.session && r.data.session.access_token;
        if (!token) return null;
        return idApi('/me', 'GET', null, token).then(function (d) {
          if (d.needs_attention) { setDone(false); setSession({ client: c, token: token }); return null; }
          return c.auth.signOut({ scope: 'local' });
        });
      }).catch(function (err) { console.error('name check:', err.message); });
    }
    window.addEventListener(EVENT, open);
    return function () { window.removeEventListener(EVENT, open); };
  }, []);
  if (!session) return null;
  function close() { session.client.auth.signOut({ scope: 'local' }).catch(function () {}); setSession(null); }
  function check() { idApi('/me', 'GET', null, session.token).then(function (d) { setDone(!d.needs_attention); }).catch(function () {}); }
  return (
    <div className="gs" role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 2147483000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
      <style>{STYLE_TAG}</style>
      <div style={{ background: '#fff', borderRadius: 16, maxWidth: 520, width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: 16 }}>
        <p style={S.muted}>Your account is waiting for approval. Please correct the details below so we can finish verifying you.</p>
        {done
          ? <div style={S.card}>✅ Your details now match your official record. You can log in once your account is approved.</div>
          : <IdentityFix token={session.token} nameOnly onChanged={check} />}
        <button style={S.btnGhost} onClick={close}>Close</button>
      </div>
    </div>
  );
}
