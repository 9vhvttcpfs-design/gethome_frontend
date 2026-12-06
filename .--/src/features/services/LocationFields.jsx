import { useState } from 'react';
import { S, Field } from './shared';
import { COUNTRY_STATES, locationsOf, canonicalState, countryOfState } from './nigeria';
import { useCountry } from '../../context/CountryContext';

const OTHER = '__other__';

// Country, state (or region) and city dropdowns for Nigeria and Ghana. Renders <Field>s, so put it inside the same
// grid the old text boxes were in. A city that is not in the list can be typed under "Other".
export default function LocationFields({ state, city, onChange, cityLabel, required }) {
  let siteCountry = 'NG';
  try { siteCountry = useCountry().activeCountry.code === 'GH' ? 'GH' : 'NG'; } catch (e) { /* used outside the country provider */ }   // eslint-disable-line react-hooks/rules-of-hooks
  const st = canonicalState(state) || '';
  const [picked, setPicked] = useState(siteCountry);
  const country = countryOfState(state) || picked;
  const gh = country === 'GH';
  const list = st ? locationsOf(st) : [];
  const known = list.indexOf(city) !== -1;
  const [typing, setTyping] = useState(!!city && !known);
  const showOther = typing || (!!city && !known);
  return (
    <>
      <Field label="Country">
        <select style={S.input} value={country} onChange={function (e) { setPicked(e.target.value); setTyping(false); onChange({ state: '', city: '' }); }}>
          <option value="NG">Nigeria</option>
          <option value="GH">Ghana</option>
        </select>
      </Field>
      <Field label={gh ? 'Region' : 'State'}>
        <select style={S.input} value={st || (state ? state : '')} required={required} onChange={function (e) { setTyping(false); onChange({ state: e.target.value, city: '' }); }}>
          <option value="">{gh ? 'Choose region…' : 'Choose state…'}</option>
          {state && !st && <option value={state}>{state}</option>}
          {COUNTRY_STATES[country].map(function (n) { return <option key={n} value={n}>{n === 'FCT' ? 'FCT (Abuja)' : n}</option>; })}
        </select>
      </Field>
      <Field label={cityLabel || 'City'}>
        <select style={S.input} value={showOther ? OTHER : (city || '')} required={required} disabled={!state}
          onChange={function (e) { if (e.target.value === OTHER) { setTyping(true); onChange({ state: state, city: '' }); } else { setTyping(false); onChange({ state: state, city: e.target.value }); } }}>
          <option value="">{state ? 'Choose city…' : (gh ? 'Choose a region first' : 'Choose a state first')}</option>
          {list.map(function (c) { return <option key={c} value={c}>{c}</option>; })}
          {state && <option value={OTHER}>Other (type it)</option>}
        </select>
        {showOther && <input style={{ ...S.input, marginTop: 6 }} required={required} placeholder="Type your city or town" value={city || ''} onChange={function (e) { onChange({ state: state, city: e.target.value }); }} />}
      </Field>
    </>
  );
}
