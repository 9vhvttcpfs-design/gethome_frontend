// Google / Apple sign-in through Supabase.
// Web: Supabase sends the user back to this site with the session in the URL.
// App (Android / iOS): sign-in opens in the system browser, which returns to the app
// through the online.trygethome.app:// link registered in AndroidManifest.xml and Info.plist.
import { Capacitor } from '@capacitor/core';

export const NATIVE_REDIRECT = 'online.trygethome.app://auth-callback';
const PENDING_KEY = 'gh_oauth_pending';

export function isNative() {
  try { return Capacitor.isNativePlatform(); } catch (e) { return false; }
}

export function oauthPending() {
  try { return localStorage.getItem(PENDING_KEY); } catch (e) { return null; }
}
export function clearOAuthPending() {
  try { localStorage.removeItem(PENDING_KEY); } catch (e) { /* ignore */ }
}

export async function startOAuth(supabase, provider) {
  try { localStorage.setItem(PENDING_KEY, provider); } catch (e) { /* ignore */ }
  if (isNative()) {
    const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true } });
    if (error) throw error;
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url: data.url, presentationStyle: 'popover' });
    return;
  }
  const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin + '/?oauth=' + provider } });
  if (error) throw error;
}

// Turns the tokens (or code) at the end of a callback URL into a Supabase session.
export async function sessionFromUrl(supabase, url) {
  const hash = (url.split('#')[1] || '');
  const query = ((url.split('?')[1] || '').split('#')[0]);
  const hp = new URLSearchParams(hash);
  const qp = new URLSearchParams(query);
  const err = hp.get('error_description') || qp.get('error_description') || hp.get('error') || qp.get('error');
  if (err) return { error: decodeURIComponent(String(err).replace(/\+/g, ' ')) };
  if (hp.get('access_token') && hp.get('refresh_token')) {
    const r = await supabase.auth.setSession({ access_token: hp.get('access_token'), refresh_token: hp.get('refresh_token') });
    return r.error ? { error: r.error.message } : { session: r.data.session };
  }
  if (qp.get('code')) {
    const r = await supabase.auth.exchangeCodeForSession(qp.get('code'));
    return r.error ? { error: r.error.message } : { session: r.data.session };
  }
  return { session: null };
}

// App only: waits for the browser to hand control back, then finishes sign-in.
export function listenNativeOAuth(supabase, onDone) {
  if (!isNative()) return function () {};
  let handle = null;
  let stopped = false;
  import('@capacitor/app').then(function (mod) {
    return mod.App.addListener('appUrlOpen', async function (ev) {
      const url = (ev && ev.url) || '';
      if (url.indexOf('online.trygethome.app://') !== 0) return;
      try { const b = await import('@capacitor/browser'); b.Browser.close().catch(function () {}); } catch (e) { /* ignore */ }
      const r = await sessionFromUrl(supabase, url);
      onDone(r.session || null, r.error || null);
    });
  }).then(function (h) { if (stopped) h.remove(); else handle = h; }).catch(function () {});
  return function () { stopped = true; if (handle) handle.remove(); };
}
