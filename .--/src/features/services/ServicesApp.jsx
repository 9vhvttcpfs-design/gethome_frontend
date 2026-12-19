import { useEffect, useState, useRef } from 'react';
import { S, DARK, GREEN, GOLD, NAVY, CAT, QUOTE_CATS, ProviderWork, DECOR_SCOPE_LABELS, SECURITY_FEATURE_LABELS, SOLAR_NEED_LABELS, STATUS, naira, setCurrency, currencyOfState, fmtDate, fmtDay, api, useLoad, Msg, Badge, Field, Stat, FilePicker, useGeo, STYLE_TAG, CheckCard, SafetyNotice, SafetyReportBox, HEAVY_LABELS, CLEAN_LABELS, FUM_LABELS } from './shared';
import ProviderPortal from './ProviderPortal';
import MapPicker from './MapPicker';
import RadarFinder, { NearbyRadar } from './Radar';
import NotificationBell from './NotificationBell';
import PriceOptions, { optKey } from './PriceOptions';
import LocationFields from './LocationFields';
import { canonicalState, stateKey, stateOfCity, STATE_CENTERS, countryOfState } from './nigeria';

// GetHome Services - customer side. Uses the customer's existing GetHome login.
// Props: user (logged-in GetHome user or null), AuthForm (the app's login/signup form), banks (bank list for provider payouts).
export default function ServicesApp({ user, AuthForm, banks, onLogin }) {
  // Outreach emails link to ?tab=services&join=provider: open straight on the provider registration screen.
  const [view, setView] = useState(function () {
    try { return new URLSearchParams(window.location.search).get('join') === 'provider' ? 'provider' : 'home'; } catch (e) { return 'home'; }
  });          // home | book | bookings | detail | provider
  // Each time the screen changes (Book now, a booking, provider dashboard...) start at the top of it, not wherever the page was scrolled.
  const rootRef = useRef(null);
  const firstView = useRef(true);
  const [category, setCategory] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [regCat, setRegCat] = useState(null);
  const [prefill, setPrefill] = useState(null);   // location picked on the home-page scan, reused by the booking form
  const catalog = useLoad(function () { return api('/catalog'); }, []);
  // null while we find out, then true/false. Providers get their dashboard; everyone else gets "Become a provider".
  const [isProvider, setIsProvider] = useState(null);
  useEffect(function () {
    if (!user) { setIsProvider(false); return; }
    let live = true;
    api('/providers/me').then(function (d) { if (live) setIsProvider(!!(d && d.providers && d.providers.length)); }).catch(function () { if (live) setIsProvider(false); });
    return function () { live = false; };
  }, [user && user.id, view]);  // eslint-disable-line react-hooks/exhaustive-deps

  // "Book now" on an optional service in a property's fee breakdown lands here with that service already chosen.
  useEffect(function () {
    function take() {
      let raw = null;
      try { raw = window.sessionStorage.getItem('gh_svc_book'); window.sessionStorage.removeItem('gh_svc_book'); } catch (e) { /* storage blocked */ }
      if (!raw) return;
      let b;
      try { b = JSON.parse(raw); } catch (e) { return; }
      if (!b || !CAT[b.category]) return;
      let city = b.city || '', state = canonicalState(b.state) || '';
      String(b.address || '').split(',').map(function (x) { return x.trim(); }).forEach(function (part) {   // "Lekki, Lagos" -> city and state
        if (!state && canonicalState(part)) state = canonicalState(part);
        if (!city && stateOfCity(part)) { city = part; state = state || stateOfCity(part); }
      });
      setCategory(b.category); setPrefill({ address: b.address || '', city: city, state: state }); setView('book');
    }
    take();
    window.addEventListener('gethome-svc-book', take);
    return function () { window.removeEventListener('gethome-svc-book', take); };
  }, []);
  // The footer link "Become a provider" lands here and opens the registration screen.
  useEffect(function () {
    let want = null;
    try { want = window.sessionStorage.getItem('gh_svc_register'); window.sessionStorage.removeItem('gh_svc_register'); } catch (e) { /* storage blocked */ }
    let join = false;
    try { join = new URLSearchParams(window.location.search).get('join') === 'provider'; } catch (e) { /* ignore */ }
    if (want || join) { setRegCat(want || 'provider'); setView('provider'); }
  }, []);
  // Returning from the payment page: ?services_payment=<bookingId>
  useEffect(function () {
    const id = new URLSearchParams(window.location.search).get('services_payment');
    if (id && user) { setOpenId(id); setView('detail'); }
  }, [user]);

  const needLogin = function (what) {
    return (
      <div style={S.card}>
        <h3 style={S.h3}>Log in to {what}</h3>
        <p style={S.muted}>Use your GetHome account. If you do not have one, create it here in a minute.</p>
        {AuthForm ? <AuthForm actionLabel={what} onSuccess={onLogin} /> : null}
      </div>
    );
  };

  useEffect(function () {
    if (firstView.current) { firstView.current = false; return; }
    const el = rootRef.current;
    if (el) { const top = el.getBoundingClientRect().top + window.pageYOffset - 70; window.scrollTo({ top: Math.max(0, top), behavior: 'auto' }); }
  }, [view, openId, category]);

  return (
    <div className="gs" ref={rootRef} style={{ fontFamily: "'Inter','Segoe UI',system-ui,sans-serif", maxWidth: 1000, margin: '0 auto' }}>
      <style>{STYLE_TAG}</style>
      <div style={{ background: 'linear-gradient(135deg,' + DARK + ',#1f7a45)', borderRadius: 18, padding: '22px 20px', color: '#fff', marginBottom: 16, position: 'relative', overflow: 'hidden' }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: 1.5, color: GOLD }}>GETHOME SERVICES</div>
        <h2 style={{ margin: '6px 0 4px', fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.4px', color: '#fff' }}>What service do you need today?</h2>
        <div style={{ opacity: 0.9, fontSize: '0.86rem' }}>More than property, a complete home solution. Your Home. Our Priority.</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
          {[['home', 'Services', ['home', 'book']], ['bookings', 'My bookings', ['bookings', 'detail']]].concat(isProvider ? [['provider', 'Provider dashboard', ['provider']]] : []).map(function (t) {
            const on = t[2].indexOf(view) !== -1;
            return <button key={t[0]} aria-current={on ? 'page' : undefined} onClick={function () { setView(t[0]); }}
              style={{ ...S.btn, background: on ? '#fff' : 'rgba(255,255,255,.12)', color: on ? DARK : '#fff', border: '1.5px solid ' + (on ? '#fff' : 'rgba(255,255,255,.55)'), boxShadow: on ? '0 2px 8px rgba(0,0,0,.18)' : 'none' }}>{t[1]}</button>;
          })}
          {user && <NotificationBell onOpenBooking={function (id) { setOpenId(id); setView('detail'); }} />}
        </div>
      </div>

      {catalog.error && <Msg m={{ err: true, text: catalog.error }} />}
      {catalog.data && !catalog.data.enabled && <Msg m={{ err: true, text: 'GetHome Services is not taking bookings right now. Please check back soon.' }} />}

      {view === 'home' && (
        <div>
          <RadarFinder first onBook={function (k, where, who) { setCategory(k); setPrefill(where ? Object.assign({}, where, who ? { provider_id: who.id, provider_name: who.name } : {}) : null); setView('book'); }} />
          <div style={{ ...S.grid(260), marginTop: 14 }}>
            {Object.keys(CAT).map(function (k) {
              return (
                <div key={k} style={{ ...S.card, marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontSize: '2rem' }}>{CAT[k].icon}</div>
                  <h3 style={{ ...S.h3, fontSize: '1.05rem', marginTop: 6 }}>{CAT[k].name}</h3>
                  <p style={{ ...S.muted, flex: 1 }}>{CAT[k].blurb}</p>
                  <button style={S.btn} disabled={catalog.data && !catalog.data.enabled} onClick={function () { setCategory(k); setPrefill(null); setView('book'); }}>Book now</button>
                </div>
              );
            })}
          </div>
          {catalog.data && catalog.data.pilot_cities && catalog.data.pilot_cities.length > 0 && (
            <p style={{ ...S.muted, marginTop: 12 }}>Now available in: <strong>{catalog.data.pilot_cities.map(function (c) { return c.charAt(0).toUpperCase() + c.slice(1); }).join(', ')}</strong>. More cities soon.</p>
          )}
          <div style={{ ...S.card, marginTop: 14, borderColor: GOLD + '88' }}>
            <h3 style={S.h3}>How it works</h3>
            <div style={S.grid(180)}>
              {[['1', 'Tell us what you need', 'Pick a service and fill a short form.'], ['2', 'We find providers near you', 'Only verified, available providers that suit your job are asked.'], ['3', 'Confirm and pay securely', 'You see the confirmed price before you pay. Money is held by GetHome.'], ['4', 'Job done, then we pay the provider', 'You confirm completion; only then is the provider paid.']].map(function (x) {
                return <div key={x[0]}><div style={{ width: 26, height: 26, borderRadius: 13, background: GOLD, color: '#fff', fontWeight: 800, textAlign: 'center', lineHeight: '26px', marginBottom: 6 }}>{x[0]}</div><div style={{ fontWeight: 700, color: NAVY, fontSize: '0.86rem' }}>{x[1]}</div><div style={S.muted}>{x[2]}</div></div>;
              })}
            </div>
          </div>
        </div>
      )}

      {view === 'book' && (!user ? needLogin('book a service') : catalog.data && (
        <BookingForm user={user} category={category} catalog={catalog.data} prefill={prefill} onBack={function () { setView('home'); }} onDone={function (id) { setOpenId(id); setView('detail'); }} />
      ))}
      {view === 'bookings' && (!user ? needLogin('see your bookings') : <MyBookings onOpen={function (id) { setOpenId(id); setView('detail'); }} />)}
      {view === 'detail' && (!user ? needLogin('see this booking') : <BookingDetail id={openId} onBack={function () { setView('bookings'); }} />)}
      {view === 'provider' && (!user ? needLogin('register as a provider') : catalog.data && <ProviderPortal catalog={catalog.data} banks={banks || []} startCategory={regCat} />)}

      {isProvider === false && view !== 'provider' && (
        <div style={{ textAlign: 'right', marginTop: 18 }}>
          <button type="button" onClick={function () { setView('provider'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            style={{ background: 'none', border: 'none', padding: 0, color: DARK, fontSize: '0.76rem', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit' }}>Become a service provider</button>
        </div>
      )}

    </div>
  );
}

// ───────────────────────── booking form ─────────────────────────
// What the customer has typed is kept on their phone or browser, per service, until they clear it themselves
// (or the booking is placed), so leaving the page and coming back never loses it.
const draftKey = function (user, category) { return 'gh_svc_draft_' + ((user && user.id) || 'guest') + '_' + category; };
function readDraft(key) { try { return JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
// Time choices every hour from 6 AM to 8 PM, shown the way people say them.
const TIME_SLOTS = (function () {
  const out = [];
  for (let h = 6; h <= 20; h++) {
    const hh = String(h).padStart(2, '0');
    out.push([hh + ':00', (h % 12 === 0 ? 12 : h % 12) + ':00 ' + (h < 12 ? 'AM' : 'PM') + (h < 12 ? ' (morning)' : h < 17 ? ' (afternoon)' : ' (evening)')]);
  }
  return out;
})();
// Pick a day with one tap: the next seven days as cards, or any later date from the calendar.
function DayPicker({ label, value, min, onChange }) {
  const [more, setMore] = useState(false);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(min + 'T12:00:00'); d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    days.push({ iso: iso, top: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-GB', { weekday: 'short' }), bottom: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) });
  }
  const inWeek = days.some(function (d) { return d.iso === value; });
  const showCal = more || (value && !inWeek);
  return (
    <div>
      <label style={S.label}>{label}</label>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        {days.map(function (d) {
          const on = d.iso === value;
          return <button type="button" key={d.iso} aria-pressed={on} onClick={function () { setMore(false); onChange(d.iso); }}
            style={{ flex: '0 0 auto', minWidth: 78, padding: '8px 10px', borderRadius: 12, border: '1.5px solid ' + (on ? GREEN : '#cbd5e1'), background: on ? GREEN : '#fff', color: on ? '#fff' : '#0f172a', textAlign: 'center', fontFamily: 'inherit' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, opacity: on ? 0.95 : 0.7 }}>{d.top}</div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800 }}>{d.bottom}</div>
          </button>;
        })}
        <button type="button" aria-pressed={showCal} onClick={function () { setMore(true); }}
          style={{ flex: '0 0 auto', minWidth: 78, padding: '8px 10px', borderRadius: 12, border: '1.5px dashed ' + (showCal ? GREEN : '#94a3b8'), background: showCal ? '#f0fdf4' : '#fff', color: '#0f172a', fontWeight: 700, fontSize: '0.8rem', fontFamily: 'inherit' }}>Another<br />date</button>
      </div>
      {showCal && <input style={{ ...S.input, marginTop: 8, maxWidth: 220 }} type="date" min={min} value={value} onChange={function (e) { onChange(e.target.value); }} />}
      {value && <div style={{ ...S.muted, marginTop: 6 }}>Selected: <strong>{fmtDay(value)}</strong></div>}
      {!value && <div style={{ ...S.muted, marginTop: 6 }}>Tap a day to choose it.</div>}
    </div>
  );
}
function BookingForm({ user, category, catalog, onBack, onDone, prefill }) {
  const pre = prefill || {};
  const subs = catalog.subcategories.filter(function (s) { return s.category_id === category; });
  const defCity = (catalog.pilot_cities && catalog.pilot_cities[0]) ? catalog.pilot_cities[0].charAt(0).toUpperCase() + catalog.pilot_cities[0].slice(1) : '';
  const key = draftKey(user, category);
  const [saved] = useState(function () { return readDraft(key); });
  const todayStr = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
  const blankF = function () { return { subcategory_code: subs.length === 1 ? subs[0].code : '', city: defCity, state: stateOfCity(defCity) || (defCity === 'Abuja' ? 'FCT' : ''), address: '', dest_address: '', scheduled_date: '', scheduled_time: '09:00', pricing_mode: QUOTE_CATS.indexOf(category) !== -1 ? 'quote' : 'instant', distance_km: '', contact_name: (user && (user.full_name || user.name)) || '', contact_phone: (user && user.phone) || '', pickup_area: '', dest_area: '' }; };
  const blankD = function () { return { bedrooms: 2, bathrooms: 1, frequency: 'once', severity: 'medium', volume: 'some', workers_needed: 2 }; };
  const blankLoc = function () { return { lat: null, lng: null, dest_lat: null, dest_lng: null }; };
  const [f, setF] = useState(function () {
    const base = Object.assign(blankF(), saved && saved.f);
    if (base.scheduled_date && base.scheduled_date < todayStr) base.scheduled_date = '';      // a date that has passed cannot be booked
    if (pre.city) base.city = pre.city; if (pre.state) base.state = pre.state; if (pre.address) base.address = pre.address;   // a location chosen just now wins
    return base;
  });
  const [d, setD] = useState(function () { return Object.assign(blankD(), saved && saved.d); });
  const [loc, setLoc] = useState(function () {
    const base = Object.assign(blankLoc(), saved && saved.loc);
    if (pre.lat !== undefined && pre.lat !== null) { base.lat = pre.lat; base.lng = pre.lng; }
    return base;
  });
  const [photos, setPhotos] = useState(function () { return (saved && saved.photos) || []; });
  const [restored, setRestored] = useState(!!saved);
  const first = useRef(true);
  useEffect(function () {
    if (first.current) { first.current = false; return; }
    try { window.localStorage.setItem(key, JSON.stringify({ f: f, d: d, loc: loc, photos: photos })); } catch (e) { /* storage full or blocked: the form still works */ }
  }, [f, d, loc, photos]);   // eslint-disable-line react-hooks/exhaustive-deps
  function clearForm() {
    if (!window.confirm('Clear everything you have filled in?')) return;
    try { window.localStorage.removeItem(key); } catch (e) { /* nothing to remove */ }
    setF(blankF()); setD(blankD()); setLoc(blankLoc()); setPhotos([]); setRestored(false); setMsg(null);
  }
  const isQuoteCat = QUOTE_CATS.indexOf(category) !== -1;
  setCurrency(currencyOfState(f.state));
  const [opts, setOpts] = useState(null);
  const [pick, setPick] = useState(null);
  const [pickOpt, setPickOpt] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  // Which states have a verified provider for this service. Until it loads we do not block anyone.
  const [coverage, setCoverage] = useState(null);
  useEffect(function () { api('/coverage').then(function (r) { setCoverage(r.coverage || []); }).catch(function () { setCoverage(null); }); }, []);
  const chosenState = canonicalState(f.state) || stateOfCity(f.city) || f.state;
  const unavailable = !!(coverage && chosenState && !coverage.some(function (c) {
    return c.category_id === category && stateKey(c.state || stateOfCity(c.city)) === stateKey(chosenState);
  }));
  const set = function (k, v) { setF(function (p) { return Object.assign({}, p, { [k]: v }); }); };
  const setDet = function (k, v) { setD(function (p) { return Object.assign({}, p, { [k]: v }); }); };
  const payload = function () { return Object.assign({ category: category, details: d }, f, loc, { photo_paths: photos }); };
  // Prices were worked out for the answers above, so any change means they must be re-checked.
  useEffect(function () { setOpts(null); setPick(null); setPickOpt(null); }, [JSON.stringify(f), JSON.stringify(d), JSON.stringify(loc)]); // eslint-disable-line react-hooks/exhaustive-deps
  const today = new Date(Date.now() + 3600000).toISOString().slice(0, 10);

  function compare() {
    setBusy(true); setMsg(null);
    api('/options', 'POST', payload()).then(function (r) {
      setOpts(r);
      const best = r.options.find(function (o) { return o.best; }) || r.options[0];
      const wanted = pre.provider_id ? r.options.find(function (o) { return o.provider_id === pre.provider_id; }) : null;     // a provider tapped on the radar
      if (pre.provider_id && !wanted && r.options.length) setMsg({ text: (pre.provider_name || 'That provider') + ' cannot take this job (date, service or area). Here are the providers who can.' });
      const first = wanted || best;
      if (first) { setPick(optKey(first)); setPickOpt(first); }
    }).catch(function (x) { setMsg({ err: true, text: x.message }); }).finally(function () { setBusy(false); });
  }
  function submit(e) {
    e.preventDefault();
    if (category === 'moving' && d.move_kind === 'goods' && !String(d.items || '').trim()) { setMsg({ err: true, text: 'Tell us what goods or materials you are moving' }); return; }
    if (f.pricing_mode === 'instant' && !opts) { compare(); return; }
    setBusy(true); setMsg(null);
    const body = payload();
    if (f.pricing_mode === 'instant' && pickOpt) { body.provider_id = pickOpt.provider_id; body.vehicle_id = pickOpt.vehicle_id; }
    api('/bookings', 'POST', body).then(function (r) { try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ } onDone(r.booking.id); })
      .catch(function (x) { setMsg({ err: true, text: x.message }); }).finally(function () { setBusy(false); });
  }
  const sel = function (k, opts, onCh, val) {
    return <select style={S.input} value={val !== undefined ? val : (f[k] || '')} onChange={function (e) { onCh ? onCh(e.target.value) : set(k, e.target.value); }}>{opts}</select>;
  };

  return (
    <form onSubmit={submit} style={S.card}>
      <button type="button" style={{ ...S.btnGhost, marginBottom: 10 }} onClick={onBack}>← Back</button>
      <h3 style={{ ...S.h3, fontSize: '1.1rem' }}>{CAT[category].icon} Book {CAT[category].name}</h3>
      {pre.provider_id && pre.provider_name && (
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '8px 12px', fontSize: '0.84rem', marginBottom: 10 }}>
          You chose <strong>{pre.provider_name}</strong>. Fill in the details, then tap <strong>See providers and prices</strong> to see their price. You can pick a different provider there.
        </div>
      )}
      {f.pricing_mode === 'quote' && (
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '10px 12px', fontSize: '0.82rem', color: '#1e3a8a', marginBottom: 10 }}>
          <div style={{ fontWeight: 800, marginBottom: 4 }}>How quotations work</div>
          <ol style={{ margin: '0 0 0 18px', padding: 0, lineHeight: 1.5 }}>
            <li>Your job is sent to providers near you who price each job themselves.</li>
            <li>They look at your details and photos, then send you a price and a short message.</li>
            <li>Quotations appear in your booking. Compare them and accept the one you like.</li>
            <li>Then you pay that price (plus GetHome's service fee, if any). The other providers are told the job is taken.</li>
          </ol>
          <div style={{ marginTop: 4 }}>Quotations take a little longer than instant booking. Use this for bigger or unusual jobs, or when no provider shows an instant price.</div>
        </div>
      )}
      {restored && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '8px 12px', margin: '6px 0 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, fontSize: '0.8rem', color: '#166534' }}>
          <span>✔ We kept what you filled in earlier. It stays here until you clear it or place the booking.</span>
          <button type="button" style={{ ...S.btnGhost, padding: '4px 10px', fontSize: '0.74rem' }} onClick={clearForm}>Clear form</button>
        </div>
      )}

      <div style={S.grid(240)}>
        <Field label="Type of service">
          {sel('subcategory_code', [<option key="" value="">Choose…</option>].concat(subs.map(function (s) { return <option key={s.code} value={s.code}>{s.name}</option>; })))}
        </Field>
        {isQuoteCat ? (
          <Field label="How booking works" hint="Providers see your details and photos, then send you a price. You compare and choose one."><div style={{ ...S.input, background: '#f8fafc' }}>By quotation</div></Field>
        ) : <Field label="How do you want to book?" hint={f.pricing_mode === 'instant' ? 'The first matching provider to accept gets the job. You see the confirmed price before paying.' : 'Providers send you their prices. You compare and pick one.'}>
          {sel('pricing_mode', [<option key="i" value="instant">Instant booking</option>, <option key="q" value="quote">Request quotations (complicated jobs)</option>])}
        </Field>}
      </div>

      {unavailable && <div style={{ padding: '10px 12px', borderRadius: 10, margin: '4px 0 8px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.86rem', fontWeight: 600 }}>Service not yet available in {chosenState === 'FCT' ? 'the FCT (Abuja)' : chosenState + ' State'}. We have no verified {(CAT[category] || {}).name ? CAT[category].name.toLowerCase() : category} providers there yet, but we are expanding soon. Please pick another state.</div>}
      <div style={S.grid(240)}>
        <LocationFields required state={f.state} city={f.city} cityLabel={category === 'moving' ? 'Pickup city' : 'City'} onChange={function (v) { setF(function (p) { return Object.assign({}, p, { state: v.state, city: v.city }); }); }} />
      </div>
      <MapPicker label={category === 'moving' ? 'Pickup location (search or tap the map)' : 'Service location (search or tap the map)'} value={{ lat: loc.lat, lng: loc.lng }} center={STATE_CENTERS[canonicalState(f.state)] || null} country={countryOfState(f.state)}
        onPick={function (r) { setLoc(function (p) { return Object.assign({}, p, { lat: r.lat, lng: r.lng }); }); setF(function (p) { return Object.assign({}, p, { address: r.address || p.address, city: r.city || p.city, state: canonicalState(r.state) || r.state || p.state, pickup_area: r.area || p.pickup_area }); }); }} />
      <Field label={category === 'moving' ? 'Pickup address' : 'Service address'} hint="Check the address and add the house number or flat. It is only shared with the provider after you pay.">
        <input style={S.input} required value={f.address} onChange={function (e) { set('address', e.target.value); }} placeholder="House number, street, area" />
      </Field>
      <div style={S.grid(240)}>
        <Field label="Your name (for the provider)"><input style={S.input} required value={f.contact_name} onChange={function (e) { set('contact_name', e.target.value); }} /></Field>
        <Field label="Phone number" hint="The provider sees this only after you have paid and the booking is confirmed."><input style={S.input} required type="tel" value={f.contact_phone} onChange={function (e) { set('contact_phone', e.target.value); }} placeholder="08012345678" /></Field>
      </div>
      {loc.lat !== null && <div style={{ marginTop: 10 }}><NearbyRadar category={category} lat={loc.lat} lng={loc.lng} state={f.state} title="Providers near this location" /></div>}

      {category === 'moving' && (
        <div>
          <MapPicker label="Destination (search or tap the map)" value={{ lat: loc.dest_lat, lng: loc.dest_lng }} height={220}
            onPick={function (r) { setLoc(function (p) { return Object.assign({}, p, { dest_lat: r.lat, dest_lng: r.lng }); }); setF(function (p) { return Object.assign({}, p, { dest_address: r.address || p.dest_address, dest_area: r.area || p.dest_area }); }); }} />
          <Field label="Destination address"><input style={S.input} required value={f.dest_address} onChange={function (e) { set('dest_address', e.target.value); }} placeholder="Where are we moving to?" /></Field>
          <Field label="Distance in km" hint="Calculated from the two pins when both are set. You can type it if you know it.">
            <input style={S.input} type="number" min="0" step="0.1" value={f.distance_km} onChange={function (e) { set('distance_km', e.target.value); }} placeholder="e.g. 12" />
          </Field>
        </div>
      )}

      <div style={S.grid(200)}>
        <div style={{ gridColumn: '1 / -1' }}><DayPicker label="When do you need it?" value={f.scheduled_date} min={today} onChange={function (v) { set('scheduled_date', v); }} /></div>
        <Field label="Preferred time"><select style={S.input} value={f.scheduled_time} onChange={function (e) { set('scheduled_time', e.target.value); }}>
          {TIME_SLOTS.map(function (t) { return <option key={t[0]} value={t[0]}>{t[1]}</option>; })}
        </select></Field>
        <Field label="Property type">
          {sel('', [<option key="" value="">Choose…</option>].concat((category === 'moving' ? ['Room / studio', 'Flat / apartment', 'Duplex / house', 'Office', 'Shop'] : isQuoteCat ? ['Flat / apartment', 'Duplex / house', 'Office', 'Shop / commercial', 'Hotel / guest house', 'Estate / compound', 'Under construction', 'Other'] : category === 'fumigation' ? ['Flat / apartment', 'Duplex / house', 'Office', 'Hotel / guest house', 'Shop / market stall', 'Restaurant / eatery', 'Warehouse / store', 'School', 'Church / mosque', 'Hospital / clinic', 'Land / plot', 'Farm', 'Estate / compound', 'Other'] : ['Flat / apartment', 'Duplex / house', 'Office', 'Shop / commercial', 'Under construction']).map(function (x) { return <option key={x} value={x}>{x}</option>; })), function (v) { setDet('property_type', v); }, d.property_type || '')}
        </Field>
      </div>

      {category === 'moving' && (
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: NAVY, margin: '4px 0 6px' }}>What are you moving?</div>
          <div style={S.grid(200)}>
            {[['household', 'Home / household', 'Furniture, boxes, appliances'], ['office', 'Office', 'Desks, chairs, files, equipment'], ['goods', 'Goods & materials', 'Building materials, stock, produce, machines']].map(function (x) {
              return <CheckCard key={x[0]} checked={(d.move_kind || 'household') === x[0]} title={x[1]} hint={x[2]} onChange={function () { setDet('move_kind', x[0]); }} />;
            })}
          </div>
          {d.move_kind === 'goods' ? (
            <div>
              <div style={S.grid(200)}>
                <Field label="Type of goods">
                  {sel('', [<option key="" value="">Choose…</option>].concat(['Building materials (cement, blocks, rods, tiles)', 'Shop / business stock', 'Farm produce', 'Machinery / equipment', 'Furniture for sale', 'Raw materials', 'Other'].map(function (x) { return <option key={x} value={x}>{x}</option>; })), function (v) { setDet('goods_type', v); }, d.goods_type || '')}
                </Field>
                <Field label="Approximate weight">
                  {sel('', [<option key="" value="">Not sure</option>].concat([['under_500kg', 'Under 500 kg'], ['500kg_1t', '500 kg – 1 tonne'], ['1t_3t', '1 – 3 tonnes'], ['3t_10t', '3 – 10 tonnes'], ['over_10t', 'Over 10 tonnes']].map(function (x) { return <option key={x[0]} value={x[0]}>{x[1]}</option>; })), function (v) { setDet('goods_weight', v); }, d.goods_weight || '')}
                </Field>
                <Field label="Loaders needed"><input style={S.input} type="number" min="0" max="12" value={d.workers_needed} onChange={function (e) { setDet('workers_needed', e.target.value); }} /></Field>
              </div>
              <Field label="What exactly are you moving? (required)"><textarea style={{ ...S.input, minHeight: 80 }} value={d.items || ''} onChange={function (e) { setDet('items', e.target.value); }} placeholder="e.g. 200 bags of cement and 50 lengths of 12mm iron rods; 30 cartons of drinks; 1 grinding machine" /></Field>
            </div>
          ) : (
          <div>
          <div style={S.grid(200)}>
            <Field label={d.move_kind === 'office' ? 'Office rooms' : 'Bedrooms (size of move)'}><input style={S.input} type="number" min="0" max="30" value={d.bedrooms} onChange={function (e) { setDet('bedrooms', e.target.value); }} /></Field>
            <Field label="How full is the load?">
              {sel('', [['few', 'A few items'], ['some', 'Some furniture'], ['many', 'Lots of furniture'], ['full', 'Everything, packed full']].map(function (x) { return <option key={x[0]} value={x[0]}>{x[1]}</option>; }), function (v) { setDet('volume', v); }, d.volume)}
            </Field>
            <Field label="Movers needed"><input style={S.input} type="number" min="0" max="12" value={d.workers_needed} onChange={function (e) { setDet('workers_needed', e.target.value); }} /></Field>
          </div>
          <Field label="Items to be moved"><textarea style={{ ...S.input, minHeight: 64 }} value={d.items || ''} onChange={function (e) { setDet('items', e.target.value); }} placeholder="Sofas, beds, wardrobes, boxes…" /></Field>
          <Field label="Furniture and appliances (sizes help us pick the right truck)"><textarea style={{ ...S.input, minHeight: 64 }} value={d.furniture || ''} onChange={function (e) { setDet('furniture', e.target.value); }} placeholder="2-door fridge, 32-inch TV, king size bed…" /></Field>
          </div>
          )}
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: NAVY, margin: '12px 0 6px' }}>What help do you need? Tick all that apply. The provider sees this before accepting.</div>
          <div style={S.grid(240)}>
            {[['packing_help', 'I need packing assistance', 'The team packs your items for you'], ['loading_help', 'I need loading and unloading help', null], ['heavy_items', 'Heavy items', 'Generator, safe, piano… choose which below'], ['electronics', 'Fridge, freezer, TV or other electronics', null], ['stairs', 'Stairs or no lift at either end', null]].map(function (x) {
              return <CheckCard key={x[0]} checked={!!d[x[0]]} title={x[1]} hint={x[2]} onChange={function (v) { setDet(x[0], v); }} />;
            })}
          </div>
          {d.heavy_items && (
            <div style={{ marginTop: 10, padding: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12 }}>
              <div style={{ fontWeight: 700, fontSize: '0.82rem', color: NAVY, marginBottom: 6 }}>Which heavy items?</div>
              <div style={S.grid(170)}>
                {Object.keys(HEAVY_LABELS).map(function (k) {
                  const list = d.heavy_list || [];
                  return <CheckCard compact key={k} checked={list.indexOf(k) !== -1} title={HEAVY_LABELS[k]} onChange={function (v) { setDet('heavy_list', v ? list.concat([k]) : list.filter(function (x) { return x !== k; })); }} />;
                })}
              </div>
              <div style={{ ...S.muted, marginTop: 6 }}>Anything else heavy? Add it under "Furniture and appliances" above.</div>
            </div>
          )}
        </div>
      )}
      {category === 'interior_decor' && (
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: NAVY, margin: '12px 0 6px' }}>Which spaces should be decorated? Tick all that apply.</div>
          <div style={S.grid(200)}>
            {Object.keys(DECOR_SCOPE_LABELS).map(function (k) {
              const list = d.decor_scope || [];
              return <CheckCard compact key={k} checked={list.indexOf(k) !== -1} title={DECOR_SCOPE_LABELS[k]} onChange={function (v) { setDet('decor_scope', v ? list.concat([k]) : list.filter(function (x) { return x !== k; })); }} />;
            })}
          </div>
          <div style={{ ...S.grid(220), marginTop: 8 }}>
            <Field label="Style you like"><input style={S.input} value={d.decor_style || ''} onChange={function (e) { setDet('decor_style', e.target.value); }} placeholder="e.g. modern, minimalist, African, classic" /></Field>
            <Field label="Budget range (optional)" hint="Helps decorators suggest what fits."><input style={S.input} value={d.budget_range || ''} onChange={function (e) { setDet('budget_range', e.target.value); }} placeholder="e.g. 500,000 to 800,000" /></Field>
            <Field label="Approx. size (sqm)"><input style={S.input} type="number" min="0" value={d.size_sqm || ''} onChange={function (e) { setDet('size_sqm', e.target.value); }} /></Field>
          </div>
          <CheckCard checked={!!d.supply_items} title="I want the decorator to supply the furniture and materials" onChange={function (v) { setDet('supply_items', v); }} />
        </div>
      )}
      {category === 'security_systems' && (
        <div>
          <div style={S.grid(200)}>
            <Field label="What do you need?">{sel('', [['new', 'A new installation'], ['upgrade', 'Upgrade or add to what I have'], ['repair', 'Repair or maintenance']].map(function (x) { return <option key={x[0]} value={x[0]}>{x[1]}</option>; }), function (v) { setDet('install_kind', v); }, d.install_kind || 'new')}</Field>
            <Field label="Number of cameras (if known)"><input style={S.input} type="number" min="0" max="200" value={d.cameras_needed || ''} onChange={function (e) { setDet('cameras_needed', e.target.value); }} /></Field>
            <Field label="Approx. size of property (sqm)"><input style={S.input} type="number" min="0" value={d.size_sqm || ''} onChange={function (e) { setDet('size_sqm', e.target.value); }} /></Field>
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: NAVY, margin: '12px 0 6px' }}>What should the system include? Tick all that apply.</div>
          <div style={S.grid(230)}>
            {Object.keys(SECURITY_FEATURE_LABELS).map(function (k) {
              const list = d.security_features || [];
              return <CheckCard key={k} checked={list.indexOf(k) !== -1} title={SECURITY_FEATURE_LABELS[k]} onChange={function (v) { setDet('security_features', v ? list.concat([k]) : list.filter(function (x) { return x !== k; })); }} />;
            })}
          </div>
        </div>
      )}
      {category === 'solar' && (
        <div>
          <div style={S.grid(200)}>
            <Field label="What is your main goal?">{sel('', [<option key="" value="">Choose…</option>].concat([['backup', 'Power backup when the light goes'], ['cut_bills', 'Reduce my electricity bill'], ['off_grid', 'Go fully off the grid']].map(function (x) { return <option key={x[0]} value={x[0]}>{x[1]}</option>; })), function (v) { setDet('solar_goal', v); }, d.solar_goal || '')}</Field>
            <Field label="Monthly electricity / fuel spend (optional)"><input style={S.input} type="number" min="0" value={d.monthly_bill || ''} onChange={function (e) { setDet('monthly_bill', e.target.value); }} placeholder="e.g. 60000" /></Field>
            <Field label="Roof type (optional)"><input style={S.input} value={d.roof_type || ''} onChange={function (e) { setDet('roof_type', e.target.value); }} placeholder="e.g. aluminium, concrete, tiles" /></Field>
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: NAVY, margin: '12px 0 6px' }}>What should the system power? Tick all that apply.</div>
          <div style={S.grid(230)}>
            {Object.keys(SOLAR_NEED_LABELS).map(function (k) {
              const list = d.solar_needs || [];
              return <CheckCard key={k} checked={list.indexOf(k) !== -1} title={SOLAR_NEED_LABELS[k]} onChange={function (v) { setDet('solar_needs', v ? list.concat([k]) : list.filter(function (x) { return x !== k; })); }} />;
            })}
          </div>
          <div style={{ ...S.grid(260), marginTop: 8 }}>
            <CheckCard checked={!!d.battery_backup} title="I want battery backup" hint="Power at night and during outages" onChange={function (v) { setDet('battery_backup', v); }} />
            <CheckCard checked={!!d.existing_inverter} title="I already have an inverter" onChange={function (v) { setDet('existing_inverter', v); }} />
          </div>
        </div>
      )}
      {category !== 'moving' && !isQuoteCat && (
        <div style={S.grid(180)}>
          <Field label={category === 'fumigation' ? 'Rooms / units (0 for open land)' : 'Bedrooms / rooms'}><input style={S.input} type="number" min="0" max="30" value={d.bedrooms} onChange={function (e) { setDet('bedrooms', e.target.value); }} /></Field>
          {category !== 'fumigation' && <Field label="Bathrooms"><input style={S.input} type="number" min="0" max="30" value={d.bathrooms} onChange={function (e) { setDet('bathrooms', e.target.value); }} /></Field>}
          <Field label="Approx. size (sqm)"><input style={S.input} type="number" min="0" value={d.size_sqm || ''} onChange={function (e) { setDet('size_sqm', e.target.value); }} /></Field>
          {category === 'cleaning' && <Field label="How often?">{sel('', [['once', 'Just once'], ['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly']].map(function (x) { return <option key={x[0]} value={x[0]}>{x[1]}</option>; }), function (v) { setDet('frequency', v); }, d.frequency)}</Field>}
          {category === 'fumigation' && /land|farm|estate|warehouse|hotel|school|hospital|church|restaurant/i.test(d.property_type || '') && (
            <div style={{ gridColumn: '1 / -1', ...S.muted }}>For land, farms and large premises, choose "Request quotations" above so providers can price by size. Add the approximate area in sqm.</div>
          )}
          {category === 'fumigation' && <Field label="Pest problem"><input style={S.input} value={d.pest_type || ''} onChange={function (e) { setDet('pest_type', e.target.value); }} placeholder="e.g. cockroaches in kitchen" /></Field>}
          {category === 'fumigation' && <Field label="How bad is it?">{sel('', [['low', 'Just starting'], ['medium', 'Noticeable'], ['high', 'Severe infestation']].map(function (x) { return <option key={x[0]} value={x[0]}>{x[1]}</option>; }), function (v) { setDet('severity', v); }, d.severity)}</Field>}
        </div>
      )}
      {category === 'fumigation' && (
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: NAVY, margin: '12px 0 6px' }}>Extra treatments? Tick all that apply. Each provider shows their own price for these.</div>
          <div style={S.grid(230)}>
            {Object.keys(FUM_LABELS).map(function (k) {
              const list = d.fumigation_options || [];
              return <CheckCard key={k} checked={list.indexOf(k) !== -1} title={FUM_LABELS[k]} onChange={function (v) { setDet('fumigation_options', v ? list.concat([k]) : list.filter(function (x) { return x !== k; })); }} />;
            })}
          </div>
        </div>
      )}
      {category === 'cleaning' && (
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: NAVY, margin: '12px 0 6px' }}>What should be cleaned? Tick all that apply. The provider sees this before accepting.</div>
          <div style={S.grid(230)}>
            {Object.keys(CLEAN_LABELS).map(function (k) {
              const list = d.cleaning_options || [];
              return <CheckCard key={k} checked={list.indexOf(k) !== -1} title={CLEAN_LABELS[k]} onChange={function (v) { setDet('cleaning_options', v ? list.concat([k]) : list.filter(function (x) { return x !== k; })); }} />;
            })}
          </div>
        </div>
      )}
      <Field label="Anything else the provider should know?"><textarea style={{ ...S.input, minHeight: 64 }} value={d.notes || ''} onChange={function (e) { setDet('notes', e.target.value); }} /></Field>
      <FilePicker label={isQuoteCat ? 'Photos of the place (recommended, up to 6). Providers quote more accurately with photos.' : 'Photos (optional, up to 6)'} purpose="booking" max={6} paths={photos} onChange={setPhotos} />

      {category === 'fumigation' && <div style={{ marginTop: 10, padding: 10, background: '#fffbeb', borderRadius: 10, fontSize: '0.78rem', color: '#92400e' }}>Safety first: you will get preparation, ventilation, re-entry and pet/child safety instructions once a provider is chosen. Only permitted fumigators are matched.</div>}

      <Msg m={msg} />
      {f.pricing_mode === 'instant' && opts && (
        <div style={{ marginTop: 14 }}>
          <h3 style={S.h3}>Choose your provider</h3>
          <PriceOptions data={opts} value={pick} onChange={function (k, o) { setPick(k); setPickOpt(o); }} />
        </div>
      )}
      {f.pricing_mode === 'instant' && opts && !opts.options.length ? (
        <button type="button" style={{ ...S.btn, marginTop: 12, width: '100%', padding: 14 }} onClick={function () { set('pricing_mode', 'quote'); }}>Request quotations instead</button>
      ) : (
        <button style={{ ...S.btn, marginTop: 12, width: '100%', padding: 14, fontSize: '0.95rem' }} disabled={busy || unavailable}>
          {busy ? 'Please wait…' : f.pricing_mode === 'quote' ? 'Request quotations' : !opts ? 'See providers and prices' : 'Book ' + (pickOpt ? pickOpt.name + ' · ' + naira(pickOpt.total) : '')}
        </button>
      )}
    </form>
  );
}

// ───────────────────────── my bookings ─────────────────────────
function MyBookings({ onOpen }) {
  const { data, error, loading } = useLoad(function () { return api('/bookings'); }, []);
  return (
    <div>
      <h3 style={S.h3}>My bookings</h3>
      {loading && <p style={S.muted}>Loading…</p>}
      {error && <Msg m={{ err: true, text: error }} />}
      {data && !data.length && <div style={S.card}><p style={S.muted}>No bookings yet. Pick a service to get started.</p></div>}
      {(data || []).map(function (b) {
        return (
          <div key={b.id} style={{ ...S.card, cursor: 'pointer' }} onClick={function () { onOpen(b.id); }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 800, color: NAVY }}>{CAT[b.category_id].icon} {CAT[b.category_id].name} <span style={{ ...S.muted, fontWeight: 500 }}>· {b.ref}</span></div>
              <Badge status={b.status} />
            </div>
            <div style={S.muted}>{fmtDay(b.scheduled_date)} · {b.city} · {b.agreed_amount ? 'Price ' + naira(b.agreed_amount, currencyOfState(b.state)) : 'Waiting for a provider price'}</div>
          </div>
        );
      })}
    </div>
  );
}

// ───────────────────────── booking detail ─────────────────────────
function BookingDetail({ id, onBack }) {
  const { data: b, error, reload } = useLoad(function () { return api('/bookings/' + id); }, [id]);
  if (b) setCurrency(b.currency || currencyOfState(b.state));
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const verified = useRef(false);
  const [safetyHidden, setSafetyHidden] = useState(false);

  // Poll while something is happening.
  useEffect(function () {
    const live = b && ['MATCHING', 'PROVIDER_ACCEPTED', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS', 'COMPLETED'].indexOf(b.status) !== -1;
    if (!live) return undefined;
    const t = setInterval(reload, 8000);
    return function () { clearInterval(t); };
  }, [b && b.status, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  // Back from the payment page: confirm with the server (covers a slow webhook).
  useEffect(function () {
    if (verified.current || !b || b.status !== 'PAYMENT_PENDING' || !new URLSearchParams(window.location.search).get('services_payment')) return;
    verified.current = true;
    api('/bookings/' + id + '/verify-payment', 'POST', {}).then(function () { reload(); window.history.replaceState({}, '', window.location.pathname); }).catch(function () { /* webhook will confirm */ });
  }, [b, id, reload]);

  function act(path, body, okText, after) {
    setBusy(true); setMsg(null);
    return api('/bookings/' + id + path, 'POST', body || {}).then(function (r) { if (okText) setMsg({ text: okText }); if (after) after(r); return reload(); })
      .catch(function (e) { setMsg({ err: true, text: e.message }); }).finally(function () { setBusy(false); });
  }
  if (error && !b) return <div><button style={S.btnGhost} onClick={onBack}>← Back</button><Msg m={{ err: true, text: error }} /></div>;
  if (!b) return <p style={S.muted}>Loading…</p>;
  const paid = ['PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS', 'COMPLETED', 'SETTLEMENT_PENDING', 'SETTLED', 'DISPUTED'].indexOf(b.status) !== -1;
  const canCancel = ['REQUESTED', 'MATCHING', 'PROVIDER_ACCEPTED', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE'].indexOf(b.status) !== -1;
  return (
    <div>
      {b.safety_required && !safetyHidden && <SafetyNotice path={'/safety-notice?role=customer&booking_id=' + id} busy={busy} onClose={function () { setSafetyHidden(true); }}
        onAccept={function () { act('/safety-ack', { accepted: true }, "Thank you. Your provider's contact details are now visible."); }} />}
      <button style={{ ...S.btnGhost, marginBottom: 10 }} onClick={onBack}>← My bookings</button>
      <div style={S.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <h3 style={{ ...S.h3, margin: 0 }}>{CAT[b.category_id].icon} {CAT[b.category_id].name} <span style={{ ...S.muted, fontWeight: 500 }}>· {b.ref}</span></h3>
          <Badge status={b.status} />
        </div>
        <div style={{ ...S.grid(160), marginTop: 12 }}>
          <Stat label="Date" value={fmtDay(b.scheduled_date) + (b.scheduled_time ? ' ' + b.scheduled_time : '')} />
          <Stat label="Location" value={b.city} />
          <Stat label={b.agreed_amount ? 'Confirmed price' : 'Price'} value={b.agreed_amount ? naira(b.agreed_amount) : 'Waiting for a provider'} tone={b.agreed_amount ? DARK : '#b45309'} />
          {b.distance_km ? <Stat label="Distance" value={b.distance_km + ' km'} /> : null}
        </div>
        <Msg m={msg} />
      </div>

      {b.status === 'MATCHING' && b.lat !== null && b.lat !== undefined && (
        <div style={S.card}><NearbyRadar category={b.category_id} lat={b.lat} lng={b.lng} state={b.state} refreshMs={15000} title={b.pricing_mode === 'quote' ? 'Providers near you are being asked for prices' : 'Searching for a provider near you…'} /></div>
      )}
      {b.status === 'MATCHING' && (
        <div style={S.card}>
          {b.pricing_mode === 'quote' ? (
            <div>
              <h3 style={S.h3}>Quotations</h3>
              {(b.quotes || []).length === 0 && <p style={S.muted}>Waiting for providers to send prices. We will notify you as they arrive.</p>}
              <div style={S.grid(230)}>
                {(b.quotes || []).map(function (q) {
                  return (
                    <div key={q.id} style={{ border: '1.5px solid #e2e8f0', borderRadius: 12, padding: 12 }}>
                      <div style={{ fontWeight: 800, color: NAVY }}>{q.provider.business_name || q.provider.name}</div>
                      <div style={S.muted}>★ {q.provider.rating_count ? Number(q.provider.rating_avg).toFixed(1) + ' (' + q.provider.rating_count + ')' : 'New'} · {q.provider.jobs_completed} jobs</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: DARK, margin: '6px 0' }}>{naira(q.amount)}</div>
                      {q.eta && <div style={S.muted}>Arrival: {q.eta}</div>}
                      {q.message && <div style={{ ...S.muted, margin: '4px 0' }}>"{q.message}"</div>}
                      <ProviderWork providerId={q.provider.id} />
                      <button style={{ ...S.btn, width: '100%', marginTop: 6 }} disabled={busy} onClick={function () { act('/quotes/' + q.id + '/accept', {}, 'Quotation accepted. Confirm and pay below.'); }}>Accept this quotation</button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : b.open_offers > 0 && b.preferred_provider_id ? (
            <div><h3 style={S.h3}>Waiting for your chosen provider</h3><p style={S.muted}>We asked the provider you picked. You will be notified as soon as they reply. If they cannot do it, you can pick another provider.</p></div>
          ) : b.preferred_provider_id ? (
            <ChooseAgain id={b.id} onDone={reload} />
          ) : b.open_offers > 0 ? (
            <div><h3 style={S.h3}>Finding your provider…</h3><p style={S.muted}>{b.open_offers} verified provider{b.open_offers > 1 ? 's have' : ' has'} been asked within {b.search_radius_km} km. The first to accept gets the job. We widen the search automatically if nobody replies.</p></div>
          ) : (
            <div>
              <h3 style={S.h3}>No provider has accepted yet</h3>
              <p style={S.muted}>We have searched up to {b.search_radius_km || 20} km. You can try again, ask providers to send quotations, or pick another date.</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button style={S.btn} disabled={busy} onClick={function () { act('/retry', {}, 'Searching again…'); }}>Search again</button>
                <button style={S.btnDark} disabled={busy} onClick={function () { act('/retry', { pricing_mode: 'quote' }, 'Quotation request sent to providers.'); }}>Request quotations instead</button>
                <input type="date" style={{ ...S.input, width: 170 }} min={new Date().toISOString().slice(0, 10)} onChange={function (e) { if (e.target.value) act('/retry', { scheduled_date: e.target.value }, 'Searching for the new date…'); }} title="Try another date" />
              </div>
            </div>
          )}
        </div>
      )}

      {b.provider && (
        <div style={S.card}>
          <h3 style={S.h3}>Your provider</h3>
          <div style={{ fontWeight: 800, color: NAVY }}>{b.provider.business_name || b.provider.name}</div>
          <div style={S.muted}>★ {b.provider.rating_count ? Number(b.provider.rating_avg).toFixed(1) + ' (' + b.provider.rating_count + ' reviews)' : 'New provider'} · {b.provider.jobs_completed} jobs · team of {b.provider.team_size}</div>
          {b.vehicle && <div style={S.muted}>Vehicle: {b.vehicle.vehicle_type.replace('_', ' ')}{b.vehicle.plate_number ? ' · ' + b.vehicle.plate_number : ''}</div>}
          {b.provider.phone && <div style={{ marginTop: 6 }}>📞 <a href={'tel:' + b.provider.phone} style={{ color: DARK, fontWeight: 700 }}>{b.provider.phone}</a></div>}
          {b.safety_required && <button style={{ ...S.btn, marginTop: 8 }} onClick={function () { setSafetyHidden(false); }}>🔒 Read the safety notice to see contact details</button>}
          {!paid && <div style={{ ...S.muted, marginTop: 6 }}>Contact details are shared after you pay.</div>}
        </div>
      )}

      {(b.status === 'PROVIDER_ACCEPTED' || b.status === 'PAYMENT_PENDING') && (
        <div style={{ ...S.card, borderColor: GREEN }}>
          <h3 style={S.h3}>Confirm and pay</h3>
          <div style={{ fontSize: '0.84rem', color: '#475569' }}>Job price {naira(b.agreed_amount)}{b.service_fee > 0 ? ' + GetHome service fee ' + naira(b.service_fee) : ''}</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: DARK }}>{naira(b.total_due || b.agreed_amount)}</div>
          <p style={S.muted}>GetHome holds your payment securely and only releases it to the provider after you confirm the job is done.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button style={S.btn} disabled={busy} onClick={function () { act('/pay', {}, null, function (r) { if (r.link) window.location.href = r.link; }); }}>Pay {naira(b.total_due || b.agreed_amount)} now</button>
            <button style={S.btnGhost} disabled={busy} onClick={function () { if (window.confirm('Look for a different provider?')) act('/decline-provider', {}, 'Looking for another provider…'); }}>Choose a different provider</button>
          </div>
          {b.status === 'PAYMENT_PENDING' && <button style={{ ...S.btnGhost, marginTop: 8 }} disabled={busy} onClick={function () {
            act('/verify-payment', {}, null, function (r) {
              const out = {
                paid: { text: 'Payment confirmed. Your booking is secured and your confirmation code is shown on this page.' },
                pending: { err: true, text: "We haven't received your payment yet. Bank transfers and USSD can take a few minutes; please check again shortly." },
                failed: { err: true, text: "Your payment didn't go through and you were not charged. Please tap the Pay button to try again." },
                mismatch: { err: true, text: "We received a payment that doesn't match the amount due. Our team has been alerted and will contact you; please don't pay again." },
                none: { err: true, text: "We couldn't find a payment for this booking. Tap the Pay button to start one." },
              }[r && r.outcome] || { text: 'Payment checked.' };
              setMsg(out);
            });
          }}>I have paid, check my payment</button>}
        </div>
      )}

      {paid && b.status !== 'DISPUTED' && b.start_code && ['PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE'].indexOf(b.status) !== -1 && (
        <div style={{ ...S.card, background: '#f0fdf4', borderColor: GREEN }}>
          <div style={S.muted}>Your confirmation code. Give it to the provider when they arrive:</div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, letterSpacing: 8, color: DARK }}>{b.start_code}</div>
        </div>
      )}

      {['PROVIDER_EN_ROUTE', 'IN_PROGRESS'].indexOf(b.status) !== -1 && (
        <div style={S.card}>
          <h3 style={S.h3}>Tracking</h3>
          {b.provider_lat ? (
            <div><div style={S.muted}>Provider shared their location {fmtDate(b.provider_loc_at)}.</div>
              <a href={'https://www.google.com/maps?q=' + b.provider_lat + ',' + b.provider_lng} target="_blank" rel="noopener noreferrer" style={{ color: DARK, fontWeight: 700 }}>Open in maps</a></div>
          ) : <div style={S.muted}>{b.status === 'PROVIDER_EN_ROUTE' ? 'Your provider is on the way. Live location appears here if they choose to share it.' : 'The job is in progress.'}</div>}
          {b.before_photo_urls && b.before_photo_urls.length > 0 && <div style={{ marginTop: 8 }}><div style={S.muted}>Before photos</div><Photos urls={b.before_photo_urls} /></div>}
        </div>
      )}

      {b.category_id === 'fumigation' && b.provider && <SafetyBox id={b.id} />}

      {b.status === 'COMPLETED' && (
        <div style={{ ...S.card, borderColor: GREEN }}>
          <h3 style={S.h3}>Is the job done?</h3>
          <p style={S.muted}>The provider marked this job complete. Please check the work. It confirms automatically if you do nothing, unless you report a problem.</p>
          {b.completion_notes && <p style={{ fontSize: '0.85rem' }}>Provider notes: {b.completion_notes}</p>}
          <Photos urls={b.completion_photo_urls} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button style={S.btn} disabled={busy} onClick={function () { act('/confirm', {}, 'Thank you! The provider will be paid.'); }}>Yes, confirm completion</button>
            <ReportProblem busy={busy} onSubmit={function (body) { return act('/dispute', body, 'Problem reported. GetHome will review it.'); }} />
            <ReportProblem refund busy={busy} onSubmit={function (body) { return act('/dispute', body, 'Refund requested. GetHome will review it and refund you if the job was not done.'); }} />
          </div>
        </div>
      )}
      {['PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS'].indexOf(b.status) !== -1 && (
        <div style={{ ...S.card, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <ReportProblem busy={busy} onSubmit={function (body) { return act('/dispute', body, 'Problem reported. GetHome will review it.'); }} />
          <ReportProblem refund busy={busy} onSubmit={function (body) { return act('/dispute', body, 'Refund requested. GetHome will review it and refund you if the job was not done.'); }} />
        </div>
      )}
      {b.status === 'DISPUTED' && <div style={{ ...S.card, borderColor: '#dc2626' }}><h3 style={S.h3}>Problem reported</h3><p style={S.muted}>{b.dispute ? b.dispute.reason : ''}. GetHome is reviewing it and payment to the provider is paused.</p>{b.dispute && b.dispute.resolution_note && <p>{b.dispute.resolution_note}</p>}</div>}

      {['SETTLEMENT_PENDING', 'SETTLED'].indexOf(b.status) !== -1 && <ReviewBox b={b} busy={busy} onSubmit={function (body) { return act('/review', body, 'Thanks for your review!'); }} />}
      {paid && b.payment && <Receipt id={b.id} />}
      {b.can_reopen && (
        <div style={{ ...S.card, borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' }}>
          <h3 style={S.h3}>Changed your mind?</h3>
          <p style={{ ...S.muted, margin: '0 0 10px' }}>You cancelled this booking before paying. Reopen it to carry on: if your provider is still free that day you keep the same provider and price and can pay straight away; otherwise we find you another provider.</p>
          <button style={S.btn} disabled={busy} onClick={function () { act('/reopen', {}, 'Booking reopened. You can continue to payment.'); }}>Reopen booking</button>
        </div>
      )}
      {b.status === 'REFUNDED' && <div style={S.card}><h3 style={S.h3}>Refunded</h3><p style={S.muted}>Your refund has been processed. Banks can take a few working days to show it.</p></div>}

      {(paid || b.provider) && ['CANCELLED', 'REFUNDED', 'REJECTED', 'SETTLED'].indexOf(b.status) === -1 && <Messages id={b.id} />}

      {canCancel && (
        <div style={S.card}>
          <button style={S.btnDanger} disabled={busy} onClick={function () {
            const why = window.prompt(paid ? 'Cancelling a paid booking may carry a fee depending on timing (free more than 24 hours before the job). Why are you cancelling?' : 'Why are you cancelling?');
            if (why !== null) act('/cancel', { reason: why }, 'Booking cancelled.');
          }}>Cancel booking</button>
          <span style={{ ...S.muted, marginLeft: 10 }}>{paid ? 'Free until 24 hours before the job; a fee applies after that.' : 'Free until you pay. You can reopen it later if you change your mind.'}</span>
        </div>
      )}

      {paid && b.provider && b.status !== 'REFUNDED' && <SafetyReportBox path={'/bookings/' + id + '/safety-report'} />}

      <div style={S.card}>
        <h3 style={S.h3}>Progress</h3>
        {(b.history || []).map(function (h, i) {
          return <div key={i} style={{ fontSize: '0.8rem', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}><strong>{(STATUS[h.to_status] || [h.to_status])[0]}</strong> <span style={S.muted}>· {fmtDate(h.created_at)}{h.note ? ' · ' + h.note : ''}</span></div>;
        })}
      </div>
      <div style={{ ...S.muted, textAlign: 'center', marginTop: 8 }}>Need help? WhatsApp or call GetHome on +234 913 064 9368</div>
    </div>
  );
}

function Photos({ urls }) {
  if (!urls || !urls.length) return null;
  return <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{urls.map(function (u) { return <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8 }} /></a>; })}</div>;
}
function ReportProblem({ onSubmit, busy, refund }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [photos, setPhotos] = useState([]);
  if (!open) return <button style={refund ? S.btnDanger : S.btnGhost} onClick={function () { setOpen(true); }}>{refund ? 'Request a refund' : 'Report a problem'}</button>;
  return (
    <div style={{ width: '100%', marginTop: 8 }}>
      {refund && <p style={S.muted}>Use this if the provider did not carry out the job. GetHome checks what happened and refunds you if the job was not done. The provider is not paid while we review.</p>}
      <Field label={refund ? 'Why are you asking for a refund?' : 'What went wrong?'}><select style={S.input} value={reason} onChange={function (e) { setReason(e.target.value); }}>
        <option value="">Choose…</option>{(refund ? ['Provider did not show up', 'Job was not carried out', 'Provider cancelled or cannot be reached', 'Job was only partly done', 'Other'] : ['Provider did not arrive', 'Job not done properly', 'Damage to my items or property', 'Quality complaint', 'Charged something else', 'Other']).map(function (x) { return <option key={x}>{x}</option>; })}</select></Field>
      <Field label="Tell us more"><textarea style={{ ...S.input, minHeight: 64 }} value={details} onChange={function (e) { setDetails(e.target.value); }} /></Field>
      <FilePicker label="Photos of the problem (optional)" purpose="dispute" max={6} paths={photos} onChange={setPhotos} />
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button style={S.btnDanger} disabled={busy || !reason} onClick={function () { onSubmit({ reason: (refund ? 'Refund request: ' : '') + reason, details: details, photo_paths: photos }); }}>{refund ? 'Send refund request' : 'Send report'}</button>
        <button style={S.btnGhost} onClick={function () { setOpen(false); }}>Close</button>
      </div>
    </div>
  );
}
function ReviewBox({ b, onSubmit, busy }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  if (b.review) return <div style={S.card}><h3 style={S.h3}>Your review</h3><div style={{ color: GOLD, fontSize: '1.2rem' }}>{'★'.repeat(b.review.rating)}{'☆'.repeat(5 - b.review.rating)}</div><div style={S.muted}>{b.review.comment}</div></div>;
  return (
    <div style={S.card}>
      <h3 style={S.h3}>Rate your provider</h3>
      <div>{[1, 2, 3, 4, 5].map(function (n) { return <button key={n} type="button" onClick={function () { setRating(n); }} style={{ background: 'none', border: 'none', fontSize: '1.8rem', cursor: 'pointer', color: n <= rating ? GOLD : '#cbd5e1' }}>★</button>; })}</div>
      <textarea style={{ ...S.input, minHeight: 60 }} placeholder="How was it? (optional)" value={comment} onChange={function (e) { setComment(e.target.value); }} />
      <button style={{ ...S.btn, marginTop: 8 }} disabled={busy} onClick={function () { onSubmit({ rating: rating, comment: comment }); }}>Submit review</button>
    </div>
  );
}
function Receipt({ id }) {
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  function load() { api('/bookings/' + id + '/receipt').then(setR).catch(function (e) { setErr(e.message); }); }
  function print() {
    const w = window.open('', '_blank');
    if (!w) return;
    const esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    w.document.write('<html><head><title>Receipt ' + esc(r.booking_ref) + '</title><style>body{font-family:Arial;max-width:520px;margin:30px auto;color:#1f2937}h2{color:#14532d}td{padding:6px 0;border-bottom:1px solid #eee}</style></head><body><h2>' + esc(r.product) + '</h2><div>' + esc(r.company) + ' · ' + esc(r.website) + ' · ' + esc(r.phone) + '</div><h3>Payment receipt</h3><table width="100%">' +
      [['Booking', r.booking_ref], ['Service', r.service], ['Date', r.date], ['Provider', r.provider], ['Payment reference', r.payment_reference], ['Paid on', r.paid_at ? new Date(r.paid_at).toLocaleString() : ''], ['Amount paid', 'NGN ' + Number(r.amount_paid).toLocaleString()], ['Refunded', 'NGN ' + Number(r.refunded || 0).toLocaleString()]].map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td align="right"><b>' + esc(x[1]) + '</b></td></tr>'; }).join('') +
      '</table><p>Thank you for choosing GetHome Services.</p><script>window.print()</script></body></html>');
    w.document.close();
  }
  return (
    <div style={S.card}>
      {!r ? <button style={S.btnGhost} onClick={load}>View receipt</button> : <button style={S.btnGhost} onClick={print}>Download / print receipt</button>}
      {err && <span style={{ color: '#b91c1c', fontSize: '0.8rem', marginLeft: 8 }}>{err}</span>}
    </div>
  );
}
function SafetyBox({ id }) {
  const { data } = useLoad(function () { return api('/bookings/' + id + '/safety'); }, [id]);
  if (!data || !data.instructions) return null;
  const i = data.instructions;
  return (
    <div style={{ ...S.card, background: '#fffbeb', borderColor: '#fde68a' }}>
      <h3 style={{ ...S.h3, color: '#92400e' }}>Before, during and after fumigation</h3>
      <ul style={{ margin: '0 0 8px 18px', padding: 0, fontSize: '0.82rem', color: '#78350f' }}>{i.general.map(function (g) { return <li key={g}>{g}</li>; })}</ul>
      {i.provider && i.provider.preparation && <div style={{ fontSize: '0.82rem' }}><strong>From your provider, preparation:</strong> {i.provider.preparation}</div>}
      {i.provider && i.provider.safety && <div style={{ fontSize: '0.82rem', marginTop: 4 }}><strong>Safety procedures:</strong> {i.provider.safety}</div>}
      {i.provider && i.provider.products && <div style={{ fontSize: '0.82rem', marginTop: 4 }}><strong>Products they use:</strong> {i.provider.products}</div>}
      {i.record && <div style={{ fontSize: '0.84rem', marginTop: 8, padding: 8, background: '#fff', borderRadius: 8 }}><strong>Treatment record:</strong> products used: {i.record.products_used}. Stay out for at least <strong>{i.record.re_entry_hours} hours</strong>{i.record.ventilation_hours ? ', then ventilate for ' + i.record.ventilation_hours + ' hours' : ''}.</div>}
    </div>
  );
}
export function Messages({ id }) {
  const { data, reload } = useLoad(function () { return api('/bookings/' + id + '/messages'); }, [id]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  useEffect(function () { const t = setInterval(reload, 10000); return function () { clearInterval(t); }; }, [reload]);
  function send() {
    if (!text.trim()) return;
    api('/bookings/' + id + '/messages', 'POST', { body: text }).then(function () { setText(''); setErr(''); reload(); }).catch(function (e) { setErr(e.message); });
  }
  return (
    <div style={S.card}>
      <h3 style={S.h3}>Messages</h3>
      <div style={{ maxHeight: 220, overflowY: 'auto', marginBottom: 8 }}>
        {(data || []).length === 0 && <div style={S.muted}>No messages yet.</div>}
        {(data || []).map(function (m) { return <div key={m.id} style={{ fontSize: '0.82rem', padding: '4px 0' }}><strong style={{ color: m.sender_role === 'provider' ? DARK : NAVY }}>{m.sender_role}:</strong> {m.body} <span style={{ ...S.muted, fontSize: '0.68rem' }}>{fmtDate(m.created_at)}</span></div>; })}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input style={S.input} value={text} maxLength={1000} onChange={function (e) { setText(e.target.value); }} onKeyDown={function (e) { if (e.key === 'Enter') send(); }} placeholder="Write a message" />
        <button style={S.btn} onClick={send}>Send</button>
      </div>
      {err && <div style={{ color: '#b91c1c', fontSize: '0.76rem' }}>{err}</div>}
    </div>
  );
}

// The provider the customer chose could not do the job: compare the others and pick again. Nothing is auto-assigned.
function ChooseAgain({ id, onDone }) {
  const [data, setData] = useState(null);
  const [pick, setPick] = useState(null);
  const [pickOpt, setPickOpt] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(function () {
    api('/bookings/' + id + '/options').then(function (r) {
      setData(r);
      const best = r.options.find(function (o) { return o.best; }) || r.options[0];
      if (best) { setPick(optKey(best)); setPickOpt(best); }
    }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }, [id]);
  function send() {
    setBusy(true); setMsg(null);
    api('/bookings/' + id + '/choose', 'POST', { provider_id: pickOpt.provider_id, vehicle_id: pickOpt.vehicle_id })
      .then(function () { setMsg({ text: 'Sent. We will tell you when they reply.' }); return onDone(); })
      .catch(function (e) { setMsg({ err: true, text: e.message }); }).finally(function () { setBusy(false); });
  }
  return (
    <div>
      <h3 style={S.h3}>Please choose another provider</h3>
      <p style={S.muted}>Your first choice could not take the job. These providers can, each at their own price.</p>
      <PriceOptions data={data} value={pick} onChange={function (k, o) { setPick(k); setPickOpt(o); }} />
      <Msg m={msg} />
      {data && data.options.length > 0 && <button style={{ ...S.btn, width: '100%', marginTop: 8 }} disabled={busy || !pickOpt} onClick={send}>{busy ? 'Sending…' : 'Send to ' + (pickOpt ? pickOpt.name + ' · ' + naira(pickOpt.total) : '')}</button>}
      {data && !data.options.length && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button style={S.btnDark} disabled={busy} onClick={function () { api('/bookings/' + id + '/retry', 'POST', { pricing_mode: 'quote' }).then(onDone).catch(function (e) { setMsg({ err: true, text: e.message }); }); }}>Request quotations instead</button>
        </div>
      )}
    </div>
  );
}
