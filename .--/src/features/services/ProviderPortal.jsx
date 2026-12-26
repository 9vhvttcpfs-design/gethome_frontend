import { useEffect, useState, useRef } from 'react';
import { S, DARK, GREEN, GOLD, NAVY, CAT, QUOTE_CATS, SERVICE_APPROVAL, API, naira, setCurrency, currencyOfState, currencySymbol, fmtDate, fmtDay, api, useLoad, Msg, Badge, Field, Stat, Tabs, FilePicker, CheckCard, SafetyNotice, SafetyReportBox, IdentityFix, HEAVY_LABELS, CLEAN_LABELS, FUM_LABELS, MOVE_EXTRA_LABELS } from './shared';
import { Messages } from './ServicesApp';
import MapPicker from './MapPicker';
import LocationFields from './LocationFields';
import { canonicalState, STATE_CENTERS, countryOfState, NG_STATES, GH_STATES } from './nigeria';

// Provider side of GetHome Services. Same GetHome login; one provider profile per category.
const DOC_LABEL = { id: 'Government ID', drivers_licence: "Driver's licence", vehicle_papers: 'Vehicle papers / ownership', insurance: 'Insurance', permit: 'Fumigation permit / licence', business_reg: 'Business registration (CAC)', certificate: 'Qualification certificate', reference: 'Reference letter', other: 'Other' };
const STATUS_COPY = {
  pending: ['Registration incomplete', 'Upload every required document so GetHome can review you.', '#b45309'],
  under_review: ['Under review', 'GetHome is checking your documents. You will be notified as soon as you are verified.', '#0369a1'],
  verified: ['Verified', 'You can go online and receive bookings.', '#15803d'],
  rejected: ['Not approved', 'Your registration was not approved. See the note below, fix the issue and contact GetHome.', '#dc2626'],
  suspended: ['Suspended', 'Your account is suspended. Contact GetHome support.', '#dc2626'],
};
const PAID_STATES = ['PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS', 'COMPLETED', 'SETTLEMENT_PENDING', 'SETTLED', 'DISPUTED'];
let AUTO_SAFETY_JOB = null;   // the safety notice pops up by itself for one job at a time; the others show a button
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ProviderPortal({ catalog, banks, startCategory }) {
  const { data, error, reload } = useLoad(function () { return api('/providers/me'); }, []);
  const [sel, setSel] = useState(null);
  const [registering, setRegistering] = useState(false);
  const [wanted, setWanted] = useState(startCategory || null);
  if (error && !data) return <Msg m={{ err: true, text: error }} />;
  if (!data) return <p style={S.muted}>Loading…</p>;
  const list = data.providers;
  if (registering || !list.length) {
    const have = list.map(function (p) { return p.category_id; });
    return <Register known={data.known_identity} wanted={wanted} catalog={catalog} banks={banks} required={data.required_documents} taken={have} onDone={function () { setRegistering(false); reload(); }} onCancel={list.length ? function () { setRegistering(false); } : null} commission={data.commission_pct} />;
  }
  const current = list.find(function (p) { return p.id === sel; }) || list[0];
  const remaining = Object.keys(CAT).filter(function (c) { return list.every(function (p) { return p.category_id !== c; }); });
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        {list.map(function (p) {
          return <button key={p.id} style={{ ...S.btnGhost, borderColor: p.id === current.id ? DARK : '#e2e8f0', background: p.id === current.id ? '#f0fdf4' : '#fff' }} onClick={function () { setSel(p.id); }}>{CAT[p.category_id].icon} {CAT[p.category_id].name}</button>;
        })}
        {remaining.length > 0 && <button style={S.btnGhost} onClick={function () { setRegistering(true); }}>+ Offer another service</button>}
      </div>
      <Dashboard key={current.id} provider={current} catalog={catalog} banks={banks} required={data.required_documents[current.category_id]} commission={data.commission_pct} reloadProvider={reload} />
    </div>
  );
}

// ───────────────────────── registration / profile form ─────────────────────────
function ProviderForm({ catalog, banks, category, initial, onSubmit, submitLabel, edit, commission, known }) {
  const subs = catalog.subcategories.filter(function (s) { return s.category_id === category; });
  const [f, setF] = useState(Object.assign({ business_name: '', full_name: '', phone: '', id_type: (known && known.id_type) || 'NIN', id_number: (known && known.id_number) || '', base_city: 'Abuja', base_state: 'FCT', base_lat: '', base_lng: '', team_size: 1, max_jobs_per_day: category === 'moving' ? 1 : 3,
    equipment: '', experience: '', references_text: '', safety_procedures: '', approved_products: '', prep_instructions: '', business_reg_no: (known && known.cac_number) || '', bank_name: '', bank_code: '', account_number: '', account_name: '' }, initial || {}));
  const [services, setServices] = useState((initial && initial.svc_provider_services) ? initial.svc_provider_services.map(function (x) { return Object.assign({}, x); }) : []);
  // An area with a state but no city means "I travel to this whole state". They are shown separately below.
  const initAreas = (initial && initial.svc_provider_areas) ? initial.svc_provider_areas : [];
  const [areas, setAreas] = useState(initAreas.filter(function (x) { return x.city; }).length ? initAreas.filter(function (x) { return x.city; }).map(function (x) { return Object.assign({}, x); }) : [{ city: 'Abuja', state: 'FCT', radius_km: 25, lat: '', lng: '' }]);
  const [travelStates, setTravelStates] = useState(initAreas.filter(function (x) { return !x.city && x.state; }).map(function (x) { return x.state; }));
  const [travels, setTravels] = useState(initAreas.some(function (x) { return !x.city && x.state; }));
  const [routes, setRoutes] = useState((initial && initial.svc_provider_routes) ? initial.svc_provider_routes.map(function (x) { return Object.assign({}, x); }) : []);
  const [vehicles, setVehicles] = useState((initial && initial.svc_provider_vehicles) ? initial.svc_provider_vehicles.map(function (x) { return Object.assign({}, x); }) : []);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = function (k, v) { setF(function (p) { return Object.assign({}, p, { [k]: v }); }); };
  setCurrency(currencyOfState(f.base_state));
  const isGH = currencyOfState(f.base_state) === 'GHS';
  const cs = currencySymbol();
  const [ghOpts, setGhOpts] = useState(null);
  // NIN check with Prembly. Agents verified at signup are already on file, so their prefilled NIN needs no new check.
  const [ninOkFor, setNinOkFor] = useState('');
  const [ninBusy, setNinBusy] = useState(false);
  const [ninMsg, setNinMsg] = useState(null);
  const ninDigits = String(f.id_number || '').replace(/\D/g, '');
  const ninVerified = f.id_type !== 'NIN' || ninOkFor === ninDigits || !!(known && known.id_type === 'NIN' && String(known.id_number).replace(/\D/g, '') === ninDigits && ninDigits.length === 11);
  async function verifyNin() {
    setNinBusy(true); setNinMsg(null);
    try {
      const r = await fetch(API + '/api/verify-nin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nin: ninDigits }) });
      const j = await r.json().catch(function () { return {}; });
      if (!r.ok || !j.verified) throw new Error(j.error || 'NIN could not be verified');
      setNinOkFor(ninDigits); setNinMsg({ text: 'NIN verified' + (j.verified_name && j.verified_name !== 'Pending Verification' ? ': ' + j.verified_name : '') });
    } catch (e) { setNinMsg({ err: true, text: e.message }); }
    setNinBusy(false);
  }
  useEffect(function () { if (isGH && !ghOpts) api('/payout-options/gh').then(setGhOpts).catch(function () { setGhOpts({ mobile_money: [], banks: [] }); }); }, [isGH, ghOpts]);
  const bankList = isGH ? (ghOpts ? ghOpts.mobile_money.concat(ghOpts.banks) : []) : banks;
  const band = ((isGH && catalog.price_bands_gh) ? catalog.price_bands_gh : catalog.price_bands)[category] || {};
  const unitLabel = category === 'moving' ? 'Price per km (' + cs + ')' : 'Price per room (' + cs + ')';
  // Plain examples so a provider understands what each price means. Values are only illustrations.
  const eg = function (ng, gh) { return (isGH ? gh : ng).toLocaleString(); };
  const costHelp = category === 'moving'
    ? { base: 'What you charge to show up and start, before distance. Example: ' + cs + eg(20000, 250) + '.', unit: 'What you charge for every kilometre driven. Example: ' + cs + eg(400, 5) + ' per km, so a 10 km move adds ' + cs + eg(4000, 50) + '.' }
    : { base: 'What you charge to show up and start, before rooms. Example: ' + cs + eg(10000, 120) + '.', unit: 'What you charge for each room. Example: ' + cs + eg(4000, 50) + ' per room, so a 3-room home adds ' + cs + eg(12000, 150) + '.' };
  const extraDefs = category === 'moving' ? MOVE_EXTRA_LABELS : category === 'cleaning' ? CLEAN_LABELS : FUM_LABELS;
  const extraHint = { electronics: [3000, 40], stairs: [2500, 30], heavy: [5000, 60], loading_help: [8000, 100], packing_help: [10000, 120], laundry_ironing: [3000, 40], carpet_upholstery: [8000, 100], inside_fridge: [2000, 30], inside_oven: [2000, 30], windows: [4000, 50], deep_clean: [6000, 80], follow_up_visit: [5000, 60], termite_treatment: [8000, 100], rodent_proofing: [6000, 80] };
  const unitPlaceholder = category === 'moving' ? 'e.g. ' + eg(400, 5) : 'e.g. ' + eg(4000, 50);
  const travelList = isGH ? GH_STATES : NG_STATES;
  const quoteCat = QUOTE_CATS.indexOf(category) !== -1;
  const toggleSvc = function (code) {
    setServices(function (cur) { return cur.some(function (x) { return x.subcategory_code === code; }) ? cur.filter(function (x) { return x.subcategory_code !== code; }) : cur.concat([{ subcategory_code: code, base_price: '', unit_price: '', quote_only: quoteCat, active: true }]); });
  };
  const upd = function (arr, setArr, i, k, v) { setArr(arr.map(function (x, j) { return j === i ? Object.assign({}, x, { [k]: v }) : x; })); };

  function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(null);
    Promise.resolve(onSubmit(Object.assign({}, f, { category: category, services: services, areas: areas.concat(travels ? travelStates.map(function (st) { return { state: st, city: '', lat: null, lng: null, radius_km: 20 }; }) : []), vehicles: vehicles, routes: routes })))
      .catch(function (x) { setMsg({ err: true, text: x.message }); window.scrollTo({ top: 0, behavior: 'smooth' }); }).finally(function () { setBusy(false); });
  }
  return (
    <form onSubmit={submit}>
      <Msg m={msg} />
      <div style={S.card}>
        <h3 style={S.h3}>About you</h3>
        <div style={S.grid(230)}>
          <Field label="Your full name"><input style={S.input} required value={f.full_name} onChange={function (e) { set('full_name', e.target.value); }} /></Field>
          <Field label="Business name (if any)"><input style={S.input} value={f.business_name || ''} onChange={function (e) { set('business_name', e.target.value); }} /></Field>
          <Field label="Phone number"><input style={S.input} required value={f.phone} onChange={function (e) { set('phone', e.target.value); }} /></Field>
          {!edit && <Field label="ID type"><select style={S.input} value={f.id_type} onChange={function (e) { set('id_type', e.target.value); }}>{['NIN', 'Ghana Card', "Driver's licence", "Voter's card", 'International passport'].map(function (x) { return <option key={x}>{x}</option>; })}</select></Field>}
          {!edit && <Field label="ID number" hint={known && known.id_number ? 'Filled in from your GetHome ' + (known.agent_type === 'agency' ? 'agency' : 'agent') + ' registration, so you do not need to type it again.' : undefined}><input style={S.input} required value={f.id_number} onChange={function (e) { set('id_number', e.target.value); }} />
            {f.id_type === 'NIN' && (ninVerified
              ? <div style={{ color: '#15803d', fontSize: '0.78rem', fontWeight: 700, marginTop: 4 }}>✓ NIN verified</div>
              : <button type="button" style={{ ...S.btn, marginTop: 6 }} disabled={ninBusy || ninDigits.length !== 11} onClick={verifyNin}>{ninBusy ? 'Verifying…' : 'Verify NIN'}</button>)}
            {ninMsg && ninMsg.err ? <Msg m={ninMsg} /> : null}</Field>}
          <Field label="Team size"><input style={S.input} type="number" min="1" value={f.team_size} onChange={function (e) { set('team_size', e.target.value); }} /></Field>
          <Field label="Jobs you can do per day"><input style={S.input} type="number" min="1" value={f.max_jobs_per_day} onChange={function (e) { set('max_jobs_per_day', e.target.value); }} /></Field>
        </div>
        <Field label="Business registration number (CAC), optional"><input style={S.input} value={f.business_reg_no || ''} onChange={function (e) { set('business_reg_no', e.target.value); }} placeholder="Leave blank if you work independently" /></Field>
        <Field label="Experience"><textarea style={{ ...S.input, minHeight: 60 }} value={f.experience || ''} onChange={function (e) { set('experience', e.target.value); }} placeholder="Years in business, kinds of jobs you do…" /></Field>
        <Field label="References (names and phone numbers)"><textarea style={{ ...S.input, minHeight: 50 }} value={f.references_text || ''} onChange={function (e) { set('references_text', e.target.value); }} /></Field>
        <Field label="Equipment you use"><textarea style={{ ...S.input, minHeight: 50 }} value={f.equipment || ''} onChange={function (e) { set('equipment', e.target.value); }} /></Field>
      </div>

      <div style={S.card}>
        <h3 style={S.h3}>{quoteCat ? 'Services you offer' : 'Services and prices'}</h3>
        {quoteCat && <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '8px 10px', fontSize: '0.8rem', color: '#1e3a8a', margin: '6px 0' }}><strong>You quote every job yourself.</strong> Tick each service you offer. When a customer near you asks for it, you see their details, address area and photos, and send your own price with a short message. If they accept and pay, the job is yours. There are no fixed prices to set.</div>}
        <div style={S.muted}>Tick each service you offer and set what you charge, so customers see your price straight away. You can also send your own price when a customer asks for a quotation: you get those requests too, for every service you tick. GetHome keeps {commission}% of each completed job.</div>
        {subs.map(function (s) {
          const idx = services.findIndex(function (x) { return x.subcategory_code === s.code; });
          const on = idx !== -1, row = services[idx] || {};
          return (
            <div key={s.code} style={{ borderTop: '1px solid #f1f5f9', padding: '8px 0' }}>
              <CheckCard checked={on} onChange={function () { toggleSvc(s.code); }} title={s.name} />
              {on && edit && (function () {
                const st = row.approval_status || 'new';
                const lab = st === 'new' ? ['Will need GetHome approval after you save', '#b45309'] : SERVICE_APPROVAL[st] || SERVICE_APPROVAL.pending;
                return <div style={{ fontSize: '0.76rem', fontWeight: 700, color: lab[1], margin: '4px 0 0 4px' }}>● {lab[0]}{st === 'rejected' && row.review_note ? ': ' + row.review_note : ''}{st === 'pending' ? '. You will be matched for it once approved.' : ''}</div>;
              })()}
              {on && quoteCat && <div style={{ ...S.muted, marginTop: 4 }}>Quotation only: you will be asked to price this service for each customer.</div>}
              {on && !quoteCat && (
                <>
                <div style={{ ...S.grid(150), marginTop: 6 }}>
                  <Field label={'Starting price (' + cs + ')'} hint={costHelp.base}><input style={S.input} type="number" min="0" placeholder={'e.g. ' + (category === 'moving' ? eg(20000, 250) : eg(10000, 120))} value={row.base_price} onChange={function (e) { upd(services, setServices, idx, 'base_price', e.target.value); }} /></Field>
                  <Field label={unitLabel} hint={costHelp.unit}><input style={S.input} type="number" min="0" placeholder={unitPlaceholder} value={row.unit_price} disabled={row.quote_only} onChange={function (e) { upd(services, setServices, idx, 'unit_price', e.target.value); }} /></Field>
                  <div style={{ paddingTop: 20 }}><CheckCard compact checked={!!row.quote_only} onChange={function (v) { upd(services, setServices, idx, 'quote_only', v); }} title="Quotations only" hint="Do not show me for instant prices" /></div>
                </div>
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '8px 10px', fontSize: '0.78rem', color: '#1e3a8a', marginTop: 6 }}>
                  {row.quote_only
                    ? <><strong>Quotations only:</strong> you set no fixed price. You are shown only to customers asking for quotations. You see their details and photos and send your own price and a short message. If they accept, they pay and the job is yours.</>
                    : <><strong>You can do both.</strong> Customers who want an instant price see the price you set here. Customers who ask for quotations also send their job to you, and you can reply with your own price for that job. Tick "Quotations only" if you never want an instant price.</>}
                </div>
                {!row.quote_only && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: NAVY }}>Optional extras you offer</div>
                    <div style={S.muted}>Set a price for each extra you do. When a customer asks for one, its price is added to their total. Leave a price empty if you do <strong>not</strong> offer it: the customer is told, and nothing is charged for it.</div>
                    <div style={{ ...S.grid(190), marginTop: 4 }}>
                      {Object.keys(extraDefs).map(function (k2) {
                        return <Field key={k2} label={extraDefs[k2] + ' (' + cs + ')'} hint={extraHint[k2] ? 'Example: ' + cs + eg(extraHint[k2][0], extraHint[k2][1]) : undefined}><input style={S.input} type="number" min="0" placeholder="Not offered" value={(row.extras || {})[k2] || ''} onChange={function (e) { upd(services, setServices, idx, 'extras', Object.assign({}, row.extras || {}, { [k2]: e.target.value })); }} /></Field>;
                      })}
                    </div>
                  </div>
                )}
                {!row.quote_only && <Advice category={category} sub={s.code} city={f.base_city} />}
              </>
              )}
            </div>
          );
        })}
      </div>

      <div style={S.card}>
        <h3 style={S.h3}>Where you work</h3>
        <div style={S.muted}>Add each area you cover. Drop a pin on the centre of your area so customers near you are matched to you accurately.</div>
        {areas.map(function (a, i) {
          return (
            <div key={i} style={{ ...S.grid(130), alignItems: 'end', borderTop: '1px solid #f1f5f9', paddingTop: 8, marginTop: 8 }}>
              <LocationFields state={a.state || ''} city={a.city || ''} onChange={function (v) { setAreas(function (cur) { return cur.map(function (x, j) { return j === i ? Object.assign({}, x, { state: v.state, city: v.city }) : x; }); }); }} />
              <Field label="Radius (km)"><input style={S.input} type="number" min="1" max="200" value={a.radius_km} onChange={function (e) { upd(areas, setAreas, i, 'radius_km', e.target.value); }} /></Field>
              <div style={{ gridColumn: '1 / -1' }}><MapPicker label={'Centre of area ' + (i + 1) + ' (search or tap the map)'} height={260} center={STATE_CENTERS[canonicalState(a.state)] || null} country={countryOfState(a.state)} value={{ lat: a.lat === '' ? null : a.lat, lng: a.lng === '' ? null : a.lng }} placeholder="Search your base, estate or landmark"
                onPick={function (r) { setAreas(function (cur) { return cur.map(function (x, j) { return j === i ? Object.assign({}, x, { lat: r.lat, lng: r.lng, city: r.city || x.city, state: canonicalState(r.state) || r.state || x.state }) : x; }); }); }} /></div>
              {areas.length > 1 && <button type="button" style={S.btnGhost} onClick={function () { setAreas(areas.filter(function (_, j) { return j !== i; })); }}>Remove</button>}
            </div>
          );
        })}
        <button type="button" style={{ ...S.btnGhost, marginTop: 8 }} onClick={function () { setAreas(areas.concat([{ city: '', state: '', radius_km: 20, lat: '', lng: '' }])); }}>+ Add another area</button>
      </div>

      <div style={S.card}>
        <h3 style={S.h3}>Travelling to other states</h3>
        <CheckCard checked={travels} onChange={setTravels} title="I travel to other states (interstate jobs)" hint="Customers in the states you pick can see and book you, even when they are far from your area." />
        {travels && (
          <div style={{ marginTop: 10 }}>
            <div style={S.muted}>Choose every state you will travel to.</div>
            <div style={{ ...S.grid(170), marginTop: 6 }}>
              {travelList.map(function (st) {
                return <CheckCard key={st} compact checked={travelStates.indexOf(st) !== -1} title={st}
                  onChange={function (v) { setTravelStates(function (cur) { return v ? cur.concat([st]) : cur.filter(function (x) { return x !== st; }); }); }} />;
              })}
            </div>
          </div>
        )}
      </div>

      {category === 'moving' && (
        <div style={S.card}>
          <h3 style={S.h3}>Your vehicles</h3>
          {vehicles.map(function (v, i) {
            return (
              <div key={i} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 8, marginTop: 8 }}>
                <div style={S.grid(150)}>
                  <Field label="Vehicle type"><select style={S.input} value={v.vehicle_type || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'vehicle_type', e.target.value); }}><option value="">Choose…</option>{catalog.vehicle_types.map(function (t) { return <option key={t.code} value={t.code}>{t.name}</option>; })}</select></Field>
                  <Field label="Plate number"><input style={S.input} value={v.plate_number || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'plate_number', e.target.value); }} /></Field>
                  <Field label="Capacity (kg)"><input style={S.input} type="number" value={v.capacity_kg || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'capacity_kg', e.target.value); }} /></Field>
                  <Field label="Workers available"><input style={S.input} type="number" min="0" value={v.workers_available === undefined ? 2 : v.workers_available} onChange={function (e) { upd(vehicles, setVehicles, i, 'workers_available', e.target.value); }} /></Field>
                  <Field label="Length (m)"><input style={S.input} type="number" step="0.1" value={v.length_m || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'length_m', e.target.value); }} /></Field>
                  <Field label="Width (m)"><input style={S.input} type="number" step="0.1" value={v.width_m || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'width_m', e.target.value); }} /></Field>
                  <Field label="Height (m)"><input style={S.input} type="number" step="0.1" value={v.height_m || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'height_m', e.target.value); }} /></Field>
                  <Field label={'Loading/unloading fee (' + cs + ')'}><input style={S.input} type="number" value={v.load_unload_fee || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'load_unload_fee', e.target.value); }} /></Field>
                  <Field label={'Extra worker fee (' + cs + ' each)'}><input style={S.input} type="number" value={v.extra_worker_fee || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'extra_worker_fee', e.target.value); }} /></Field>
                  <Field label={'Packing fee (' + cs + ')'}><input style={S.input} type="number" value={v.packing_fee || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'packing_fee', e.target.value); }} /></Field>
                </div>
                <Field label="Insurance details"><input style={S.input} value={v.insurance_details || ''} onChange={function (e) { upd(vehicles, setVehicles, i, 'insurance_details', e.target.value); }} /></Field>
                <FilePicker label="Vehicle photos" purpose="vehicle" max={4} paths={v.photo_paths || []} onChange={function (p) { upd(vehicles, setVehicles, i, 'photo_paths', p); }} />
                <button type="button" style={{ ...S.btnGhost, marginTop: 8 }} onClick={function () { setVehicles(vehicles.filter(function (_, j) { return j !== i; })); }}>Remove vehicle</button>
              </div>
            );
          })}
          <button type="button" style={{ ...S.btnGhost, marginTop: 8 }} onClick={function () { setVehicles(vehicles.concat([{ vehicle_type: '', workers_available: 2 }])); }}>+ Add a vehicle</button>
        </div>
      )}

      {category === 'moving' && (
        <div style={S.card}>
          <h3 style={S.h3}>Your price for specific routes</h3>
          <div style={S.muted}>Optional. Set your own price for a route, for example Kuje to Lugbe {cs}14,000 and Kuje to Guzape {cs}21,000. When a customer's pickup and destination match, this price is used instead of the per-km price. Use the area names customers will see (Kuje, Lugbe, Guzape…).</div>
          {routes.map(function (r, i) {
            return (
              <div key={i} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 8, marginTop: 8 }}>
                <div style={S.grid(150)}>
                  <Field label="From (pickup area)"><input style={S.input} value={r.from_area || ''} onChange={function (e) { upd(routes, setRoutes, i, 'from_area', e.target.value); }} placeholder="Kuje" /></Field>
                  <Field label="To (destination area)"><input style={S.input} value={r.to_area || ''} onChange={function (e) { upd(routes, setRoutes, i, 'to_area', e.target.value); }} placeholder="Lugbe" /></Field>
                  <Field label="Vehicle (optional)"><select style={S.input} value={r.vehicle_type || ''} onChange={function (e) { upd(routes, setRoutes, i, 'vehicle_type', e.target.value); }}><option value="">Any of my vehicles</option>{catalog.vehicle_types.map(function (v) { return <option key={v.code} value={v.code}>{v.name}</option>; })}</select></Field>
                  <Field label={'Your price (' + cs + ')'}><input style={S.input} type="number" min="1" value={r.price || ''} onChange={function (e) { upd(routes, setRoutes, i, 'price', e.target.value); }} /></Field>
                </div>
                <Advice category="moving" sub={(services[0] || {}).subcategory_code || ''} city={f.base_city} from={r.from_area} to={r.to_area} vehicle={r.vehicle_type} />
                <button type="button" style={{ ...S.btnGhost, marginTop: 6 }} onClick={function () { setRoutes(routes.filter(function (_, j) { return j !== i; })); }}>Remove route</button>
              </div>
            );
          })}
          <button type="button" style={{ ...S.btnGhost, marginTop: 8 }} onClick={function () { setRoutes(routes.concat([{ from_area: '', to_area: '', vehicle_type: '', price: '' }])); }}>+ Add a route price</button>
        </div>
      )}

      {category === 'fumigation' && (
        <div style={S.card}>
          <h3 style={S.h3}>Safety information (required)</h3>
          <Field label="Approved products and treatment methods you use"><textarea style={{ ...S.input, minHeight: 70 }} required value={f.approved_products || ''} onChange={function (e) { set('approved_products', e.target.value); }} /></Field>
          <Field label="Your safety procedures"><textarea style={{ ...S.input, minHeight: 70 }} required value={f.safety_procedures || ''} onChange={function (e) { set('safety_procedures', e.target.value); }} /></Field>
          <Field label="What customers must do before you arrive (shown to them)"><textarea style={{ ...S.input, minHeight: 70 }} required value={f.prep_instructions || ''} onChange={function (e) { set('prep_instructions', e.target.value); }} /></Field>
        </div>
      )}

      {edit && (
        <div style={S.card}>
          <h3 style={S.h3}>{isGH ? 'Mobile money or bank account for payouts' : 'Bank account for payouts'}</h3>
          <div style={S.grid(220)}>
            <Field label={isGH ? 'Mobile money / bank' : 'Bank'}><select style={S.input} value={f.bank_code || ''} onChange={function (e) { const b = bankList.find(function (x) { return x.code === e.target.value; }); set('bank_code', e.target.value); set('bank_name', b ? b.name : ''); }}><option value="">{isGH ? 'Choose mobile money or bank…' : 'Choose bank…'}</option>{bankList.map(function (b) { return <option key={b.code} value={b.code}>{b.name}</option>; })}</select></Field>
            <Field label={isGH ? 'Mobile money number or account number' : 'Account number'}><input style={S.input} maxLength={isGH ? 16 : 10} value={f.account_number || ''} onChange={function (e) { set('account_number', e.target.value.replace(/\D/g, '')); }} /></Field>
            <Field label="Account name"><input style={S.input} value={f.account_name || ''} onChange={function (e) { set('account_name', e.target.value); }} /></Field>
          </div>
        </div>
      )}
      <button style={{ ...S.btn, width: '100%', padding: 14 }} disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
    </form>
  );
}

function Register({ wanted, catalog, banks, required, taken, onDone, onCancel, commission, known }) {
  const open = Object.keys(CAT).filter(function (c) { return taken.indexOf(c) === -1; });
  const [category, setCategory] = useState(open.indexOf(wanted) !== -1 ? wanted : open[0]);
  const [alsoFum, setAlsoFum] = useState(false);
  const [step, setStep] = useState('form');
  const [created, setCreated] = useState(null);
  const [fumCreated, setFumCreated] = useState(null);
  const [fumError, setFumError] = useState('');
  const [docs, setDocs] = useState({});
  const [work, setWork] = useState([]);
  const [fum, setFum] = useState({ approved_products: '', safety_procedures: '', prep_instructions: '', services: [] });
  const setFumField = function (k, v) { setFum(function (c) { return Object.assign({}, c, { [k]: v }); }); };
  const req = required[category] || [];
  // Cleaners who also fumigate fill in their fumigation details on this same form. Their ID and
  // documents are reused, so nothing has to be uploaded or typed twice.
  const fumOn = category === 'cleaning' && alsoFum && open.indexOf('fumigation') !== -1;
  const fumSubs = catalog.subcategories.filter(function (x) { return x.category_id === 'fumigation'; });
  function docList(skip) {
    const documents = [];
    Object.keys(docs).forEach(function (t) { if (skip.indexOf(t) === -1) (docs[t] || []).forEach(function (p) { documents.push({ doc_type: t, file_path: p }); }); });
    return documents;
  }
  function submit(body) {
    if (fumOn) {
      if (!fum.services.length) return Promise.reject(new Error('Choose at least one fumigation service you offer.'));
      if (!fum.approved_products.trim() || !fum.safety_procedures.trim() || !fum.prep_instructions.trim()) return Promise.reject(new Error('Fill in your fumigation products, safety procedures and customer preparation instructions.'));
    }
    return api('/providers/register', 'POST', Object.assign({}, body, { referral_code: (function () { try { return (window.sessionStorage.getItem('gh_ref') || window.localStorage.getItem('gh_referral_code') || '').toUpperCase(); } catch (e) { return ''; } })(), documents: docList(['permit', 'certificate']), portfolio: work.map(function (x) { return { file_path: x }; }) })).then(function (r) {
      setCreated(r);
      if (!fumOn) { setStep('done'); return null; }
      const fb = Object.assign({}, body, { category: 'fumigation', services: fum.services.map(function (c) { return { subcategory_code: c, base_price: 0, unit_price: 0, quote_only: true, active: true }; }), vehicles: [], routes: [],
        approved_products: fum.approved_products, safety_procedures: fum.safety_procedures, prep_instructions: fum.prep_instructions });
      return api('/providers/register', 'POST', Object.assign({}, fb, { documents: docList([]) }))
        .then(function (r2) { setFumCreated(r2); }).catch(function (e) { setFumError(e.message || 'Could not save your fumigation details.'); })
        .then(function () { setStep('done'); });
    });
  }
  if (step === 'done') {
    return <div style={S.card}><h3 style={S.h3}>Registration received ✅</h3><p style={S.muted}>{created.status === 'under_review' ? 'GetHome is now reviewing your documents. You will be notified when you are verified.' : 'Open your dashboard and upload the remaining required documents so we can review you.'}</p>{fumCreated && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 10, marginBottom: 10, fontSize: '0.84rem', color: '#166534' }}>Your fumigation details were submitted too, using the same ID and documents. {fumCreated.status === 'under_review' ? 'GetHome is reviewing them.' : 'Upload your fumigation permit from your dashboard so GetHome can review it.'}</div>}{alsoFum && fumError && category === 'cleaning' && open.indexOf('fumigation') !== -1 && <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: 10, marginBottom: 10, fontSize: '0.84rem', color: '#78350f' }}>Your cleaning registration is saved, but we could not save your fumigation details ({fumError}). It is the same account, so you can add them now.<div style={{ marginTop: 8 }}><button style={S.btn} onClick={function () { setCategory('fumigation'); setAlsoFum(false); setFumError(''); setDocs({}); setCreated(null); setStep('form'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Continue: add fumigation details</button></div></div>}<button style={S.btn} onClick={onDone}>Go to my dashboard</button></div>;
  }
  return (
    <div>
      <div style={{ ...S.card, borderColor: GOLD + '99' }}>
        <h3 style={{ ...S.h3, fontSize: '1.1rem' }}>Become a service provider</h3>
        <p style={S.muted}>Earn from customers near you. You use your existing GetHome account. GetHome verifies every provider before they receive bookings, and keeps {commission}% of each completed job (you receive {100 - commission}%).</p>
        <Field label="What do you provide?">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {open.map(function (c) { return <button type="button" key={c} style={{ ...S.btnGhost, borderColor: c === category ? DARK : '#e2e8f0', background: c === category ? '#f0fdf4' : '#fff' }} onClick={function () { setCategory(c); }}>{CAT[c].icon} {CAT[c].name}</button>; })}
          </div>
        </Field>
        {category === 'cleaning' && open.indexOf('fumigation') !== -1 && (
          <div style={{ marginTop: 10 }}><CheckCard checked={alsoFum} onChange={setAlsoFum} title="I also offer fumigation services" hint="Pest control. You will fill in a few fumigation details below, and your ID and documents are reused." /></div>
        )}
        <div style={{ ...S.muted, marginTop: 8 }}>You can offer more than one service. Each one is checked and approved by GetHome before you get requests for it. To add a different kind of service later, use "+ Offer another service" on your dashboard.</div>
        {onCancel && <button type="button" style={{ ...S.btnGhost, marginTop: 8 }} onClick={onCancel}>Cancel</button>}
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Documents</h3>
        <div style={S.muted}>Upload clear photos or PDFs. Required: {req.map(function (t) { return DOC_LABEL[t]; }).join(', ')}. A CAC certificate is optional, so independent cleaners and movers can skip it.{fumOn ? ' Your ID is used for your fumigation registration too.' : ''}</div>
        {req.concat(category === 'fumigation' ? ['business_reg', 'certificate'] : category === 'moving' ? ['insurance', 'business_reg'] : (category === 'solar' || category === 'security_systems') ? ['reference', 'business_reg', 'certificate'] : fumOn ? ['reference', 'business_reg', 'permit'] : ['reference', 'business_reg']).map(function (t) {
          return <FilePicker key={category + t} label={DOC_LABEL[t] + (req.indexOf(t) !== -1 ? ' (required)' : ' (optional)')} purpose="doc" max={3} accept="image/*,application/pdf" paths={docs[t] || []} onChange={function (p) { setDocs(function (d) { return Object.assign({}, d, { [t]: p }); }); }} />;
        })}
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Photos of your work (optional)</h3>
        <div style={S.muted}>Customers can see these when choosing a provider. Jobs you have done, installations, finished rooms. You can add or change them any time from your dashboard.</div>
        <FilePicker label="" purpose="portfolio" max={12} paths={work} onChange={setWork} />
      </div>
      {fumOn && (
        <div style={S.card}>
          <h3 style={S.h3}>Fumigation details (required)</h3>
          <div style={S.muted}>Fill this in once, and GetHome registers you for fumigation as well. Your name, ID, area and documents above are reused. Add your fumigation permit above when you have it: GetHome needs it before fumigation bookings go live.</div>
          <Field label="Fumigation services you offer">
            <div style={S.grid(220)}>
              {fumSubs.map(function (x) {
                return <CheckCard key={x.code} compact title={x.name} checked={fum.services.indexOf(x.code) !== -1}
                  onChange={function (v) { setFumField('services', v ? fum.services.concat([x.code]) : fum.services.filter(function (c) { return c !== x.code; })); }} />;
              })}
            </div>
            <div style={S.muted}>You quote each fumigation job yourself, so there is no price to set now.</div>
          </Field>
          <Field label="Approved products and treatment methods you use"><textarea style={{ ...S.input, minHeight: 70 }} value={fum.approved_products} onChange={function (e) { setFumField('approved_products', e.target.value); }} /></Field>
          <Field label="Your safety procedures"><textarea style={{ ...S.input, minHeight: 70 }} value={fum.safety_procedures} onChange={function (e) { setFumField('safety_procedures', e.target.value); }} /></Field>
          <Field label="What customers must do before you arrive (shown to them)"><textarea style={{ ...S.input, minHeight: 70 }} value={fum.prep_instructions} onChange={function (e) { setFumField('prep_instructions', e.target.value); }} /></Field>
        </div>
      )}
      <ProviderForm key={category} known={known} catalog={catalog} banks={banks} category={category} onSubmit={submit} submitLabel="Submit registration" commission={commission} />
    </div>
  );
}

// ───────────────────────── dashboard ─────────────────────────
function Dashboard({ provider: p, catalog, banks, required, commission, reloadProvider }) {
  setCurrency(currencyOfState(p.base_state));
  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState(null);
  const jobs = useLoad(function () { return api('/providers/' + p.id + '/jobs'); }, [p.id]);
  const earnings = useLoad(function () { return api('/providers/' + p.id + '/earnings'); }, [p.id]);
  const notes = useLoad(function () { return api('/notifications'); }, []);
  const copy = STATUS_COPY[p.status];
  const verified = p.status === 'verified';
  const refresh = function () { jobs.reload(); earnings.reload(); notes.reload(); reloadProvider(); };

  // keep requests fresh while online
  useEffect(function () { if (!verified) return undefined; const t = setInterval(function () { jobs.reload(); }, 15000); return function () { clearInterval(t); }; }, [verified]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleOnline() {
    api('/providers/' + p.id + '/online', 'POST', { online: !p.is_online }).then(function () { reloadProvider(); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  const J = jobs.data || { offers: [], active: [], history: [] };
  const E = earnings.data;
  const unread = (notes.data || []).filter(function (n) { return !n.is_read && n.audience === 'provider'; }).length;
  return (
    <div>
      <div style={{ ...S.card, borderColor: copy[2] }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 800, color: NAVY, fontSize: '1.05rem' }}>{p.business_name || p.full_name}</div>
            <div style={{ fontWeight: 700, color: copy[2], fontSize: '0.82rem' }}>{copy[0]}</div>
            <div style={S.muted}>{copy[1]}{p.status_note ? ' Note: ' + p.status_note : ''}</div>
          </div>
          <button style={{ ...S.btn, background: p.is_online ? '#dc2626' : GREEN, minWidth: 140 }} disabled={!verified} onClick={toggleOnline}>{p.is_online ? 'Go offline' : 'Go online'}</button>
        </div>
        {p.is_online && <div style={{ ...S.muted, color: DARK, fontWeight: 700, marginTop: 6 }}>● You are online and can receive booking requests.</div>}
      </div>
      <Msg m={msg} />
      <Tabs active={tab} onChange={function (t) { setTab(t); if (t === 'notifications') api('/notifications/read', 'POST', {}).then(notes.reload); }} tabs={[['overview', 'Overview'], ['requests', 'Requests' + (J.offers.length ? ' (' + J.offers.length + ')' : '')], ['active', 'Active jobs' + (J.active.length ? ' (' + J.active.length + ')' : '')], ['history', 'Completed'], ['earnings', 'Earnings'], ['services', 'Services & availability'], ['profile', 'Profile & documents'], ['notifications', 'Alerts' + (unread ? ' (' + unread + ')' : '')]]} />

      {tab === 'overview' && (
        <div>
          <div style={S.grid(150)}>
            <Stat label="Open requests" value={J.offers.length} />
            <Stat label="Active jobs" value={J.active.length} />
            <Stat label="Jobs completed" value={p.jobs_completed} />
            <Stat label="Rating" value={p.rating_count ? '★ ' + Number(p.rating_avg).toFixed(1) + ' (' + p.rating_count + ')' : 'No reviews yet'} />
            <Stat label="Available to withdraw" value={E ? naira(E.available) : '-'} tone={GREEN} />
            <Stat label="Waiting for customer confirmation" value={E ? naira(E.pending_confirmation) : '-'} />
          </div>
          {!verified && <div style={{ ...S.card, marginTop: 12 }}><h3 style={S.h3}>To get verified</h3><p style={S.muted}>Required documents: {required.map(function (t) { return DOC_LABEL[t]; }).join(', ')}. Upload them in "Profile & documents".</p></div>}
        </div>
      )}
      {tab === 'requests' && (
        <div>
          {!verified && <Msg m={{ err: true, text: 'You can accept jobs once GetHome has verified your account.' }} />}
          {J.offers.length === 0 && <div style={S.card}><p style={S.muted}>{p.is_online ? 'No requests right now. New ones appear here instantly and by email.' : 'Go online to receive requests.'}</p></div>}
          {J.offers.map(function (o) { return <JobCard key={o.id} job={o} provider={p} kind="offer" commission={commission} onChange={refresh} />; })}
        </div>
      )}
      {tab === 'active' && (<div>{J.active.length === 0 && <div style={S.card}><p style={S.muted}>No active jobs.</p></div>}{J.active.map(function (o) { return <JobCard key={o.id} job={o} provider={p} kind="active" commission={commission} onChange={refresh} />; })}</div>)}
      {tab === 'history' && (<div>{J.history.length === 0 && <div style={S.card}><p style={S.muted}>Nothing here yet.</p></div>}{J.history.map(function (o) { return <JobCard key={o.id} job={o} provider={p} kind="history" commission={commission} onChange={refresh} />; })}</div>)}
      {tab === 'earnings' && <Earnings p={p} data={E} commission={commission} reload={refresh} />}
      {tab === 'services' && <ServicesTab p={p} catalog={catalog} banks={banks} commission={commission} onSaved={refresh} />}
      {tab === 'profile' && <ProfileTab p={p} catalog={catalog} banks={banks} required={required} commission={commission} onSaved={refresh} />}
      {tab === 'notifications' && (
        <div>{(notes.data || []).filter(function (n) { return n.audience === 'provider'; }).length === 0 && <div style={S.card}><p style={S.muted}>No alerts yet.</p></div>}
          {(notes.data || []).filter(function (n) { return n.audience === 'provider'; }).map(function (n) { return <div key={n.id} style={{ ...S.card, borderLeft: '4px solid ' + (n.is_read ? '#e2e8f0' : GREEN) }}><div style={{ fontWeight: 800, color: NAVY, fontSize: '0.88rem' }}>{n.title}</div><div style={S.muted}>{n.message}</div><div style={{ ...S.muted, fontSize: '0.68rem' }}>{fmtDate(n.created_at)}</div></div>; })}</div>
      )}
    </div>
  );
}

function JobCard({ job: j, provider: p, kind, commission, onChange }) {
  setCurrency(currencyOfState(p.base_state));
  const cs = currencySymbol();
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState({ amount: '', eta: '', message: '' });
  const [code, setCode] = useState('');
  const [photos, setPhotos] = useState([]);
  const [notes, setNotes] = useState('');
  const [safety, setSafety] = useState({ products_used: '', re_entry_hours: 4, ventilation_hours: 2, notes: '' });
  const [delivered, setDelivered] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const watch = useRef(null);
  useEffect(function () { if (j.safety_required && kind === 'active' && !AUTO_SAFETY_JOB) { AUTO_SAFETY_JOB = j.id; setSafetyOpen(true); } if (!j.safety_required && AUTO_SAFETY_JOB === j.id) AUTO_SAFETY_JOB = null; }, [j.safety_required, j.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = j.details || {};
  function post(path, body, ok) {
    setBusy(true); setMsg(null);
    return api('/jobs/' + j.id + path, 'POST', Object.assign({ provider_id: p.id }, body || {})).then(function (r) { if (ok) setMsg({ text: ok }); onChange(); return r; })
      .catch(function (e) { setMsg({ err: true, text: e.message }); onChange(); }).finally(function () { setBusy(false); });
  }
  useEffect(function () { return function () { if (watch.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watch.current); }; }, []);
  function shareLocation() {
    if (!navigator.geolocation) return;
    if (sharing) { navigator.geolocation.clearWatch(watch.current); watch.current = null; setSharing(false); return; }
    setSharing(true);
    let last = 0;
    watch.current = navigator.geolocation.watchPosition(function (pos) {
      if (Date.now() - last < 20000) return; last = Date.now();
      api('/jobs/' + j.id + '/location', 'POST', { provider_id: p.id, lat: pos.coords.latitude, lng: pos.coords.longitude }).catch(function () {});
    }, function () { setSharing(false); }, { enableHighAccuracy: true });
  }
  const earn = j.earnings || (j.offer && j.offer.proposed_earnings);
  return (
    <div style={S.card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ fontWeight: 800, color: NAVY }}>{CAT[j.category_id].icon} {j.subcategory_code.replace(/_/g, ' ')} <span style={{ ...S.muted, fontWeight: 500 }}>· {j.ref}</span></div>
        <Badge status={j.status} />
      </div>
      <div style={{ ...S.grid(150), marginTop: 8 }}>
        <Stat label="When" value={fmtDay(j.scheduled_date) + (j.scheduled_time ? ' ' + j.scheduled_time : '')} />
        <Stat label="Area" value={j.city} />
        {j.offer && j.offer.distance_km !== null && j.offer.distance_km !== undefined && <Stat label="Distance from you" value={j.offer.distance_km + ' km'} />}
        {j.distance_km ? <Stat label="Trip distance" value={j.distance_km + ' km'} /> : null}
        <Stat label={kind === 'offer' && j.pricing_mode === 'quote' ? 'Customer pays' : 'Job price'} value={j.agreed_amount ? naira(j.agreed_amount) : j.offer && j.offer.proposed_amount ? naira(j.offer.proposed_amount) : 'You quote'} />
        {earn ? <Stat label={'You earn (after ' + commission + '% GetHome fee)'} value={naira(earn)} tone={GREEN} /> : null}
      </div>
      <div style={{ ...S.muted, marginTop: 8 }}>
        {d.property_type ? d.property_type + ' · ' : ''}{d.bedrooms !== undefined ? d.bedrooms + ' bedroom(s) · ' : ''}{d.bathrooms ? d.bathrooms + ' bathroom(s) · ' : ''}{d.size_sqm ? d.size_sqm + ' sqm · ' : ''}
        {d.frequency && d.frequency !== 'once' ? d.frequency + ' · ' : ''}{d.pest_type ? d.pest_type + ' (' + d.severity + ') · ' : ''}{d.volume ? 'load: ' + d.volume + ' · ' : ''}{d.heavy_items ? 'heavy items · ' : ''}
        {d.workers_needed ? d.workers_needed + ' workers · ' : ''}{d.packing_help ? 'packing · ' : ''}{d.loading_help ? 'loading/unloading' : ''}
      </div>
      {(function () {
        const tags = [];
        if (d.packing_help) tags.push(['📦', 'Needs packing assistance']);
        if (d.loading_help) tags.push(['🚚', 'Needs loading and unloading']);
        if (d.heavy_items) tags.push(['🏋️', 'Heavy items' + ((d.heavy_list || []).length ? ': ' + d.heavy_list.map(function (k) { return HEAVY_LABELS[k] || k; }).join(', ') : '')]);
        if (d.electronics) tags.push(['🧊', 'Fridge / freezer / electronics']);
        if (d.stairs) tags.push(['🪜', 'Stairs or no lift']);
        (d.cleaning_options || []).forEach(function (k) { tags.push(['🧽', CLEAN_LABELS[k] || k]); });
        if (!tags.length) return null;
        return (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: NAVY, letterSpacing: 0.4, marginBottom: 4 }}>THE CUSTOMER NEEDS</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {tags.map(function (t, i) { return <span key={i} style={{ padding: '4px 10px', borderRadius: 16, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontSize: '0.78rem', fontWeight: 600 }}>{t[0]} {t[1]}</span>; })}
            </div>
          </div>
        );
      })()}
      {(j.photo_urls || []).length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 800, color: NAVY, letterSpacing: 0.4, marginBottom: 4 }}>PHOTOS FROM THE CUSTOMER ({j.photo_urls.length})</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {j.photo_urls.map(function (u) { return <a key={u} href={u} target="_blank" rel="noopener noreferrer" title="Tap to enlarge"><img src={u} alt="Customer photo" loading="lazy" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 10, border: '1.5px solid #e2e8f0', display: 'block' }} /></a>; })}
          </div>
        </div>
      )}
      {d.move_kind === 'goods' && <div style={{ fontSize: '0.82rem', marginTop: 4 }}><strong>Goods & materials move</strong>{d.goods_type ? ': ' + d.goods_type : ''}{d.goods_weight ? ' (about ' + ({ under_500kg: 'under 500 kg', '500kg_1t': '500 kg - 1 tonne', '1t_3t': '1 - 3 tonnes', '3t_10t': '3 - 10 tonnes', over_10t: 'over 10 tonnes' })[d.goods_weight] + ')' : ''}</div>}
      {d.move_kind === 'office' && <div style={{ fontSize: '0.82rem', marginTop: 4 }}><strong>Office move</strong></div>}
      {d.items && <div style={{ fontSize: '0.82rem', marginTop: 4 }}><strong>{d.move_kind === 'goods' ? 'Goods:' : 'Items:'}</strong> {d.items}</div>}
      {d.furniture && <div style={{ fontSize: '0.82rem' }}><strong>Furniture/appliances:</strong> {d.furniture}</div>}
      {d.notes && <div style={{ fontSize: '0.82rem' }}><strong>Notes:</strong> {d.notes}</div>}
      {j.address ? (
        <div style={{ marginTop: 8, padding: 10, background: '#f0fdf4', borderRadius: 10, fontSize: '0.84rem' }}>
          <div><strong>Address:</strong> {j.address}{j.lat ? <> · <a href={'https://www.google.com/maps?q=' + j.lat + ',' + j.lng} target="_blank" rel="noopener noreferrer">map</a></> : null}</div>
          {j.dest_address && <div><strong>Destination:</strong> {j.dest_address}</div>}
          {j.customer && (
            <div style={{ marginTop: 4 }}><strong>Customer:</strong> {j.customer.name || ''} {j.customer.phone ? <a href={'tel:' + j.customer.phone}>{j.customer.phone}</a> : ''}
              {j.customer.phone && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                  <a href={'tel:' + j.customer.phone} style={{ ...S.btn, textDecoration: 'none', padding: '8px 14px' }}>📞 Call</a>
                  <a href={'https://wa.me/' + String(j.customer.phone).replace(/[^0-9]/g, '').replace(/^0/, '234')} target="_blank" rel="noopener noreferrer" style={{ ...S.btnGhost, textDecoration: 'none', padding: '8px 14px' }}>💬 WhatsApp</a>
                </div>
              )}
            </div>
          )}
        </div>
      ) : j.safety_required ? (
        <div style={{ marginTop: 8 }}><button style={S.btn} onClick={function () { setSafetyOpen(true); }}>🔒 Read the safety notice to see the address and customer contact</button></div>
      ) : kind !== 'history' && <div style={{ ...S.muted, marginTop: 6 }}>🔒 The exact address and customer contact appear after the customer pays.</div>}
      {j.safety_required && safetyOpen && <SafetyNotice path={'/safety-notice?role=provider&booking_id=' + j.id + '&provider_id=' + p.id} busy={busy} onClose={function () { setSafetyOpen(false); AUTO_SAFETY_JOB = null; }}
        onAccept={function () { post('/safety-ack', { accepted: true }, 'Thank you. The address and customer contact are now visible.').then(function (r) { if (r) { setSafetyOpen(false); AUTO_SAFETY_JOB = null; } }); }} />}
      {PAID_STATES.indexOf(j.status) !== -1 && <SafetyReportBox path={'/jobs/' + j.id + '/safety-report'} providerId={p.id} />}
      <Msg m={msg} />

      {kind === 'offer' && j.pricing_mode === 'instant' && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <button style={S.btn} disabled={busy || p.status !== 'verified'} onClick={function () { post('/accept', {}, 'Job accepted! The customer will now confirm and pay.'); }}>Accept job</button>
          <button style={S.btnGhost} disabled={busy} onClick={function () { post('/reject', {}, 'Declined.'); }}>Decline</button>
          {j.offer && <span style={{ ...S.muted, alignSelf: 'center' }}>Reply before {fmtDate(j.offer.expires_at)}</span>}
        </div>
      )}
      {kind === 'offer' && j.pricing_mode === 'quote' && (
        <div style={{ marginTop: 10 }}>
          {j.my_quote ? <div style={{ fontWeight: 700, color: DARK }}>You quoted {naira(j.my_quote.amount)}. Waiting for the customer.</div> : null}
          <div style={S.grid(150)}>
            <Field label={'Your price (' + cs + ')'}><input style={S.input} type="number" min="1" value={quote.amount} onChange={function (e) { setQuote({ ...quote, amount: e.target.value }); }} /></Field>
            <Field label="When can you come?"><input style={S.input} value={quote.eta} onChange={function (e) { setQuote({ ...quote, eta: e.target.value }); }} placeholder="e.g. 8am on the day" /></Field>
          </div>
          <Field label="Message to customer"><input style={S.input} value={quote.message} onChange={function (e) { setQuote({ ...quote, message: e.target.value }); }} /></Field>
          {quote.amount > 0 && <div style={S.muted}>You would receive {naira(quote.amount * (1 - commission / 100))} after the {commission}% GetHome fee.</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button style={S.btn} disabled={busy || p.status !== 'verified' || !quote.amount} onClick={function () { post('/quote', { amount: quote.amount, eta: quote.eta, message: quote.message }, 'Quotation sent.'); }}>{j.my_quote ? 'Update quotation' : 'Send quotation'}</button>
            <button style={S.btnGhost} disabled={busy} onClick={function () { post('/reject', {}, 'Declined.'); }}>Not interested</button>
          </div>
        </div>
      )}
      {kind === 'active' && (
        <div style={{ marginTop: 10 }}>
          {(j.status === 'PROVIDER_ACCEPTED' || j.status === 'PAYMENT_PENDING') && <div style={S.muted}>Waiting for the customer to pay.</div>}
          {j.status === 'PAYMENT_CONFIRMED' && <button style={S.btn} disabled={busy} onClick={function () { post('/en-route', {}, 'Customer notified that you are on the way.'); }}>I am on the way</button>}
          {['PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE'].indexOf(j.status) !== -1 && (
            <div style={{ marginTop: 10 }}>
              <Field label="Start the job: ask the customer for their 4-digit code"><input style={{ ...S.input, maxWidth: 160, letterSpacing: 4, fontWeight: 800 }} inputMode="numeric" maxLength={4} value={code} onChange={function (e) { setCode(e.target.value.replace(/\D/g, '')); }} /></Field>
              <FilePicker label={j.category_id === 'cleaning' ? 'Before photos (recommended)' : 'Photos before starting (optional)'} purpose="job" max={6} paths={photos} onChange={setPhotos} />
              <button style={{ ...S.btnDark, marginTop: 8 }} disabled={busy || code.length !== 4} onClick={function () { post('/start', { code: code, before_photo_paths: photos }, 'Job started.'); }}>Start job</button>
              <button style={{ ...S.btnGhost, marginTop: 8, marginLeft: 8 }} onClick={shareLocation}>{sharing ? '⏹ Stop sharing my location' : '📍 Share my live location with the customer'}</button>
            </div>
          )}
          {j.status === 'IN_PROGRESS' && (
            <div style={{ marginTop: 10 }}>
              {j.category_id === 'fumigation' && (
                <div style={{ background: '#fffbeb', padding: 10, borderRadius: 10, marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.84rem' }}>Treatment record (required)</strong>
                  <Field label="Products used"><input style={S.input} value={safety.products_used} onChange={function (e) { setSafety({ ...safety, products_used: e.target.value }); }} /></Field>
                  <div style={S.grid(150)}>
                    <Field label="Customer must stay out (hours)"><input style={S.input} type="number" min="0" value={safety.re_entry_hours} onChange={function (e) { setSafety({ ...safety, re_entry_hours: e.target.value }); }} /></Field>
                    <Field label="Ventilate for (hours)"><input style={S.input} type="number" min="0" value={safety.ventilation_hours} onChange={function (e) { setSafety({ ...safety, ventilation_hours: e.target.value }); }} /></Field>
                  </div>
                </div>
              )}
              {j.category_id === 'moving' && <label style={{ fontSize: '0.84rem' }}><input type="checkbox" checked={delivered} onChange={function (e) { setDelivered(e.target.checked); }} /> All items were delivered to the destination</label>}
              <FilePicker label={j.category_id === 'cleaning' ? 'After photos' : 'Completion photos'} purpose="job" max={8} paths={photos} onChange={setPhotos} />
              <Field label="Notes for the customer"><input style={S.input} value={notes} onChange={function (e) { setNotes(e.target.value); }} /></Field>
              <button style={{ ...S.btn, marginTop: 8 }} disabled={busy || (j.category_id === 'moving' && !delivered) || (j.category_id === 'fumigation' && !safety.products_used)} onClick={function () { post('/complete', { photo_paths: photos, notes: notes, delivered: delivered, safety_record: safety }, 'Marked complete. The customer will confirm.'); }}>Mark job complete</button>
              <button style={{ ...S.btnGhost, marginTop: 8, marginLeft: 8 }} onClick={shareLocation}>{sharing ? '⏹ Stop sharing location' : '📍 Share live location'}</button>
            </div>
          )}
          {['PAYMENT_CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS'].indexOf(j.status) !== -1 && <details style={{ marginTop: 10 }}><summary style={{ cursor: 'pointer', fontSize: '0.8rem', color: '#b91c1c' }}>Report a problem with this job</summary>
            <ProviderDispute busy={busy} onSubmit={function (reason, details) { return post('/dispute', { reason: reason, details: details }, 'Reported to GetHome.'); }} /></details>}
          {j.status !== 'PROVIDER_ACCEPTED' && j.status !== 'PAYMENT_PENDING' && <Messages id={j.id} />}
        </div>
      )}
      {kind === 'active' && (j.status === 'PROVIDER_ACCEPTED' || j.status === 'PAYMENT_PENDING') && <Messages id={j.id} />}
    </div>
  );
}
function ProviderDispute({ onSubmit, busy }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  return <div><input style={{ ...S.input, margin: '6px 0' }} placeholder="What happened?" value={reason} onChange={function (e) { setReason(e.target.value); }} /><textarea style={{ ...S.input, minHeight: 50 }} placeholder="Details" value={details} onChange={function (e) { setDetails(e.target.value); }} /><button style={{ ...S.btnDanger, marginTop: 6 }} disabled={busy || !reason} onClick={function () { onSubmit(reason, details); }}>Send to GetHome</button></div>;
}

function Earnings({ p, data, commission, reload }) {
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!data) return <p style={S.muted}>Loading…</p>;
  function withdraw() {
    setBusy(true); setMsg(null);
    api('/providers/' + p.id + '/payouts', 'POST', {}).then(function () { setMsg({ text: 'Withdrawal requested. GetHome will pay it to your bank account.' }); reload(); })
      .catch(function (e) { setMsg({ err: true, text: e.message }); }).finally(function () { setBusy(false); });
  }
  return (
    <div>
      <div style={S.grid(160)}>
        <Stat label="Available to withdraw" value={naira(data.available)} tone={GREEN} />
        <Stat label="Waiting for customer confirmation" value={naira(data.pending_confirmation)} />
        <Stat label="Withdrawal in progress" value={naira(data.in_payout)} />
        <Stat label="Paid out so far" value={naira(data.paid_out)} />
      </div>
      <div style={{ ...S.card, marginTop: 12 }}>
        <button style={S.btn} disabled={busy || data.available <= 0} onClick={withdraw}>Withdraw {naira(data.available)}</button>
        <span style={{ ...S.muted, marginLeft: 10 }}>Paid to {p.account_number ? p.bank_name + ' ' + p.account_number : 'your bank account (add it in Profile & documents)'}</span>
        <Msg m={msg} />
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Commission breakdown</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.8rem' }}>
            <thead><tr>{['Booking', 'Customer paid', 'GetHome fee', 'You earn', 'Status'].map(function (h) { return <th key={h} style={{ textAlign: 'left', padding: 6, borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>{h}</th>; })}</tr></thead>
            <tbody>{data.commissions.map(function (c) {
              return <tr key={c.booking_id}><td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{c.svc_bookings && c.svc_bookings.ref}</td><td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{naira(c.gross_amount)}</td><td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{naira(c.commission_amount)} ({c.commission_pct}%)</td><td style={{ padding: 6, borderBottom: '1px solid #f1f5f9', fontWeight: 800 }}>{naira(c.provider_amount)}</td><td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{({ held: 'Waiting for customer', earned: 'Available', paid_out: 'Paid', reversed: 'Refunded' })[c.status]}</td></tr>;
            })}</tbody>
          </table>
          {!data.commissions.length && <div style={S.muted}>No earnings yet.</div>}
        </div>
      </div>
      <div style={S.card}>
        <h3 style={S.h3}>Payment history</h3>
        {data.payouts.map(function (x) { return <div key={x.id} style={{ fontSize: '0.82rem', padding: '5px 0', borderBottom: '1px solid #f1f5f9' }}><strong>{naira(x.amount)}</strong> · {x.status} · {fmtDate(x.requested_at)}{x.note ? ' · ' + x.note : ''}</div>; })}
        {!data.payouts.length && <div style={S.muted}>No withdrawals yet.</div>}
      </div>
    </div>
  );
}

function ServicesTab({ p, catalog, banks, commission, onSaved }) {
  const [msg, setMsg] = useState(null);
  const [win, setWin] = useState((p.svc_provider_availability || []).map(function (w) { return Object.assign({}, w); }));
  const hasDay = function (n) { return win.some(function (w) { return w.weekday === n; }); };
  function saveHours() {
    api('/providers/' + p.id, 'PUT', { availability: win }).then(function () { setMsg({ text: 'Working hours saved.' }); onSaved(); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  return (
    <div>
      <div style={S.card}>
        <h3 style={S.h3}>Working hours</h3>
        <div style={S.muted}>Customers are only matched to you inside these hours. With none selected you are open every day.</div>
        {DAYS.map(function (name, n) {
          const w = win.find(function (x) { return x.weekday === n; });
          return (
            <div key={n} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '5px 0', flexWrap: 'wrap' }}>
              <label style={{ width: 110, fontSize: '0.84rem' }}><input type="checkbox" checked={hasDay(n)} onChange={function (e) { setWin(e.target.checked ? win.concat([{ weekday: n, start_time: '08:00', end_time: '18:00' }]) : win.filter(function (x) { return x.weekday !== n; })); }} /> {name}</label>
              {w && <><input type="time" style={{ ...S.input, width: 120 }} value={w.start_time} onChange={function (e) { setWin(win.map(function (x) { return x.weekday === n ? { ...x, start_time: e.target.value } : x; })); }} /> to <input type="time" style={{ ...S.input, width: 120 }} value={w.end_time} onChange={function (e) { setWin(win.map(function (x) { return x.weekday === n ? { ...x, end_time: e.target.value } : x; })); }} /></>}
            </div>
          );
        })}
        <button style={{ ...S.btn, marginTop: 8 }} onClick={saveHours}>Save hours</button>
        <Msg m={msg} />
      </div>
      <h3 style={S.h3}>Services, prices, areas {p.category_id === 'moving' ? 'and vehicles' : ''}</h3>
      <ProviderForm catalog={catalog} banks={banks} category={p.category_id} initial={p} edit commission={commission} submitLabel="Save changes"
        onSubmit={function (b) { return api('/providers/' + p.id, 'PUT', { services: b.services, areas: b.areas, vehicles: b.vehicles, routes: b.routes, team_size: b.team_size, max_jobs_per_day: b.max_jobs_per_day, equipment: b.equipment, safety_procedures: b.safety_procedures, approved_products: b.approved_products, prep_instructions: b.prep_instructions }).then(function (r) { setMsg({ text: (r && r.pending_approval && r.pending_approval.length) ? 'Saved. GetHome must approve the new service' + (r.pending_approval.length > 1 ? 's' : '') + ' (' + r.pending_approval.join(', ').replace(/_/g, ' ') + ') before you receive requests for ' + (r.pending_approval.length > 1 ? 'them' : 'it') + '.' : 'Saved.' }); onSaved(); window.scrollTo({ top: 0, behavior: 'smooth' }); }); }} />
    </div>
  );
}

function ProfileTab({ p, catalog, banks, required, commission, onSaved }) {
  const [docPaths, setDocPaths] = useState({});
  const [msg, setMsg] = useState(null);
  const have = (p.svc_provider_documents || []);
  function upload(type, paths) {
    setDocPaths(function (d) { return Object.assign({}, d, { [type]: paths }); });
    const fresh = paths.filter(function (x) { return !have.some(function (h) { return h.file_path === x; }); });
    Promise.all(fresh.map(function (path) { return api('/providers/' + p.id + '/documents', 'POST', { doc_type: type, file_path: path }); }))
      .then(function () { setMsg({ text: 'Document uploaded.' }); setDocPaths({}); onSaved(); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  return (
    <div>
      <IdentityFix onChanged={onSaved} />
      <div style={S.card}>
        <h3 style={S.h3}>Verification documents</h3>
        <Msg m={msg} />
        {required.concat(['insurance', 'business_reg', 'certificate', 'reference', 'other'].filter(function (t) { return required.indexOf(t) === -1; })).map(function (t) {
          const mine = have.filter(function (d) { return d.doc_type === t; });
          return (
            <div key={t} style={{ borderTop: '1px solid #f1f5f9', padding: '8px 0' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{DOC_LABEL[t]} {required.indexOf(t) !== -1 && <span style={{ color: '#b91c1c' }}>*</span>}</div>
              {mine.map(function (d) { return <div key={d.id} style={{ fontSize: '0.78rem', color: d.status === 'approved' ? '#15803d' : d.status === 'rejected' ? '#dc2626' : '#b45309' }}>● {d.status}{d.note ? ' - ' + d.note : ''} <span style={S.muted}>({fmtDate(d.uploaded_at)})</span></div>; })}
              <FilePicker label="" purpose="doc" max={3} accept="image/*,application/pdf" paths={docPaths[t] || []} onChange={function (paths) { upload(t, paths); }} />
            </div>
          );
        })}
      </div>
      <WorkPhotos p={p} onSaved={onSaved} />
      <h3 style={S.h3}>Profile and bank account</h3>
      <ProviderForm catalog={catalog} banks={banks} category={p.category_id} initial={p} edit commission={commission} submitLabel="Save profile"
        onSubmit={function (b) { return api('/providers/' + p.id, 'PUT', { full_name: b.full_name, business_name: b.business_name, phone: b.phone, team_size: b.team_size, max_jobs_per_day: b.max_jobs_per_day, experience: b.experience, references_text: b.references_text, equipment: b.equipment, bank_name: b.bank_name, bank_code: b.bank_code, account_number: b.account_number, account_name: b.account_name }).then(function () { setMsg({ text: 'Profile saved.' }); onSaved(); window.scrollTo({ top: 0, behavior: 'smooth' }); }); }} />
    </div>
  );
}

// Optional photos of the provider's work. Customers see them when comparing providers.
function WorkPhotos({ p, onSaved }) {
  const [items, setItems] = useState(function () { return (p.portfolio || []).map(function (x) { return { file_path: x.file_path, url: x.url, caption: x.caption || '' }; }); });
  const [fresh, setFresh] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  function save(next) {
    setBusy(true); setMsg(null);
    api('/providers/' + p.id + '/portfolio', 'PUT', { items: next.map(function (x) { return { file_path: x.file_path, caption: x.caption }; }) })
      .then(function () { setMsg({ text: 'Saved.' }); onSaved(); }).catch(function (e) { setMsg({ err: true, text: e.message }); }).finally(function () { setBusy(false); });
  }
  function added(paths) {
    const more = paths.filter(function (x) { return !items.some(function (i) { return i.file_path === x; }); }).map(function (x) { return { file_path: x, url: null, caption: '' }; });
    const next = items.concat(more);
    setItems(next); setFresh([]);
    if (more.length) save(next);
  }
  return (
    <div style={S.card}>
      <h3 style={S.h3}>Photos of your work (optional)</h3>
      <div style={S.muted}>Customers can open these when they compare providers. Add finished jobs, installations or rooms you have decorated. Up to 24 photos.</div>
      <Msg m={msg} />
      {items.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 8, margin: '8px 0' }}>
          {items.map(function (x, i) {
            return (
              <div key={x.file_path} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 6 }}>
                {x.url ? <img src={x.url} alt="" loading="lazy" style={{ width: '100%', height: 90, objectFit: 'cover', borderRadius: 8 }} /> : <div style={{ height: 90, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', borderRadius: 8, ...S.muted }}>Saved</div>}
                <input style={{ ...S.input, marginTop: 4, padding: '5px 8px', fontSize: '0.74rem' }} placeholder="Caption (optional)" value={x.caption} maxLength={140} onChange={function (e) { const v = e.target.value; setItems(function (cur) { return cur.map(function (y, j) { return j === i ? Object.assign({}, y, { caption: v }) : y; }); }); }} />
                <button type="button" style={{ ...S.btnGhost, marginTop: 4, padding: '3px 8px', fontSize: '0.72rem', width: '100%' }} disabled={busy} onClick={function () { const next = items.filter(function (_, j) { return j !== i; }); setItems(next); save(next); }}>Remove</button>
              </div>
            );
          })}
        </div>
      )}
      {items.length > 0 && <button type="button" style={S.btn} disabled={busy} onClick={function () { save(items); }}>{busy ? 'Saving…' : 'Save captions'}</button>}
      {items.length < 24 && <FilePicker label="Add photos" purpose="portfolio" max={24 - items.length} paths={fresh} onChange={added} />}
    </div>
  );
}

// Shows what other verified providers charge (only when at least 3 compare, and only min / typical / max).
function Advice({ category, sub, city, from, to, vehicle }) {
  const [a, setA] = useState(null);
  const [busy, setBusy] = useState(false);
  const isRoute = from !== undefined;
  function load() {
    setBusy(true);
    const q = '?category=' + category + '&subcategory_code=' + encodeURIComponent(sub || '') + '&city=' + encodeURIComponent(city || '') + (isRoute ? '&from=' + encodeURIComponent(from || '') + '&to=' + encodeURIComponent(to || '') + '&vehicle_type=' + encodeURIComponent(vehicle || '') : '');
    api('/rate-advice' + q).then(setA).catch(function () { setA({ error: true }); }).finally(function () { setBusy(false); });
  }
  const line = function (label, st) { return st ? <div>{label}: typical <strong>{naira(st.typical)}</strong> (range {naira(st.min)} to {naira(st.max)}, {st.count} providers)</div> : null; };
  return (
    <div style={{ fontSize: '0.76rem', marginTop: 4 }}>
      <button type="button" style={{ ...S.btnGhost, padding: '4px 10px', fontSize: '0.72rem' }} disabled={busy || (isRoute && (!from || !to))} onClick={load}>{busy ? '…' : '💡 What do others charge?'}</button>
      {a && (
        <div style={{ marginTop: 4, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 8, color: '#78350f' }}>
          {a.error ? 'Could not load advice.' : isRoute ? (a.route ? line('Other movers on this route', a.route) : 'Not enough providers have priced this route yet to show a guide.')
            : (a.base || a.unit) ? <div>{line('Starting price', a.base)}{line(category === 'moving' ? 'Price per km' : 'Price per room', a.unit)}</div> : 'Not enough providers in your area yet to show a guide.'}
        </div>
      )}
    </div>
  );
}
