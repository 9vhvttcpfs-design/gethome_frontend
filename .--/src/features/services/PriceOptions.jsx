import { S, DARK, GREEN, GOLD, NAVY, naira, setCurrency, ProviderWork } from './shared';

// Compare providers by their own price for this exact job. The cheapest is preselected ("Best price"); the customer
// can pick anyone else. Nothing is assigned until the customer confirms.
export const optKey = function (o) { return o.provider_id + ':' + (o.vehicle_id || ''); };

export default function PriceOptions({ data, value, onChange, }) {
  if (!data) return null;
  setCurrency(data.currency);
  if (!data.options.length) return <p style={S.muted}>No provider can give an instant price for this job right now. Try another date or time, or request quotations instead.</p>;
  return (
    <div>
      <div style={{ ...S.muted, marginBottom: 8 }}>Prices are each provider's own, worked out from their rates and your answers{data.service_fee > 0 ? '. A ' + naira(data.service_fee) + ' GetHome service fee is added at payment' : ''}. The cheapest is selected. Choose anyone you prefer.</div>
      {data.options.map(function (o) {
        const k = optKey(o), on = k === value;
        return (
          <label key={k} style={{ display: 'block', position: 'relative', border: '2px solid ' + (on ? GREEN : '#e2e8f0'), background: on ? '#f0fdf4' : '#fff', borderRadius: 12, padding: '10px 12px', marginBottom: 8, cursor: 'pointer' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <input type="radio" name="price-option" checked={on} onChange={function () { onChange(k, o); }} style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }} />
              <span aria-hidden="true" style={{ width: 20, height: 20, minWidth: 20, borderRadius: '50%', border: '2px solid ' + (on ? GREEN : '#94a3b8'), background: '#fff', marginTop: 2, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on && <span style={{ width: 10, height: 10, borderRadius: '50%', background: GREEN }} />}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ fontWeight: 800, color: NAVY }}>{o.name}{o.vehicle_type ? <span style={{ fontWeight: 600, color: '#475569' }}> · {o.vehicle_type.replace(/_/g, ' ')}</span> : null}</div>
                  <div style={{ fontWeight: 800, color: DARK, fontSize: '1.05rem' }}>{naira(o.price)}</div>
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: 2 }}>
                  {o.rating_count ? '★ ' + Number(o.rating_avg).toFixed(1) + ' (' + o.rating_count + ')' : 'New provider'} · {o.jobs_completed || 0} jobs{o.distance_km !== null ? ' · ' + o.distance_km + ' km from you' : ''}{o.team_size ? ' · team of ' + o.team_size : ''}
                  {o.best && <span style={{ marginLeft: 8, background: GOLD, color: '#fff', borderRadius: 10, padding: '1px 8px', fontWeight: 800, fontSize: '0.68rem' }}>BEST PRICE</span>}
                  {o.route_price && <span style={{ marginLeft: 6, color: GREEN, fontWeight: 700 }}>· set price for this route</span>}
                </div>
                <div onClick={function (e) { e.preventDefault(); e.stopPropagation(); }}><ProviderWork providerId={o.provider_id} /></div>
                {o.unavailable && o.unavailable.length > 0 && (
                  <div style={{ marginTop: 5, fontSize: '0.76rem', color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '5px 8px' }}>
                    ⚠ {o.name} does not offer: <strong>{o.unavailable.join(', ')}</strong>. {o.unavailable.length === 1 ? 'It is' : 'These are'} not added to the price.
                  </div>
                )}
                {on && o.breakdown && (
                  <div style={{ marginTop: 6, fontSize: '0.76rem', color: '#475569' }}>
                    {o.breakdown.map(function (b, i) { return <div key={i} style={{ display: 'flex', justifyContent: 'space-between', maxWidth: 360 }}><span>{b.label}</span><span>{naira(b.amount)}</span></div>; })}
                    {data.service_fee > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', maxWidth: 360 }}><span>GetHome service fee</span><span>{naira(data.service_fee)}</span></div>}
                    <div style={{ display: 'flex', justifyContent: 'space-between', maxWidth: 360, fontWeight: 800, color: DARK, borderTop: '1px solid #e2e8f0', marginTop: 3, paddingTop: 3 }}><span>You pay</span><span>{naira(o.total)}</span></div>
                  </div>
                )}
              </div>
            </div>
          </label>
        );
      })}
    </div>
  );
}
