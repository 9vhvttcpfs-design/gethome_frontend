import { useState } from 'react';
import { S, Field } from './shared';
import { NG_STATES, NG_LOCATIONS, canonicalState } from './nigeria';

const OTHER = '__other__';

// State and city dropdowns that list every Nigerian state and its main cities. Renders two <Field>s, so put it
// inside the same grid the old text boxes were in. A city that is not in the list can be typed under "Other".
export default function LocationFields({ state, city, onChange, cityLabel, required }) {
  const st = canonicalState(state) || '';
  const list = st ? NG_LOCATIONS[st] : [];
  const known = list.indexOf(city) !== -1;
  const [typing, setTyping] = useState(!!city && !known);
  const showOther = typing || (!!city && !known);
  return (
    <>
      <Field label="State">
        <select style={S.input} value={st || (state ? state : '')} required={required} onChange={function (e) { setTyping(false); onChange({ state: e.target.value, city: '' }); }}>
          <option value="">Choose state…</option>
          {state && !st && <option value={state}>{state}</option>}
          {NG_STATES.map(function (n) { return <option key={n} value={n}>{n === 'FCT' ? 'FCT (Abuja)' : n}</option>; })}
        </select>
      </Field>
      <Field label={cityLabel || 'City'}>
        <select style={S.input} value={showOther ? OTHER : (city || '')} required={required} disabled={!state}
          onChange={function (e) { if (e.target.value === OTHER) { setTyping(true); onChange({ state: state, city: '' }); } else { setTyping(false); onChange({ state: state, city: e.target.value }); } }}>
          <option value="">{state ? 'Choose city…' : 'Choose a state first'}</option>
          {list.map(function (c) { return <option key={c} value={c}>{c}</option>; })}
          {state && <option value={OTHER}>Other (type it)</option>}
        </select>
        {showOther && <input style={{ ...S.input, marginTop: 6 }} required={required} placeholder="Type your city or town" value={city || ''} onChange={function (e) { onChange({ state: state, city: e.target.value }); }} />}
      </Field>
    </>
  );
}
