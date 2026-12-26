// Clickable summary tiles that double as filters. Used in place of small pill tab bars.
export default function StatTiles({ items, active, onSelect, margin }) {
  const n = items.length;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(' + (n > 3 ? 2 : n) + ', minmax(0,1fr))', gap: 10, margin: margin == null ? '0 0 16px 0' : margin }} className={'gh-tiles gh-tiles-' + n}>
      {items.map(function (it) {
        const on = active === it.key;
        const c = it.color || '#0a2240';
        return (
          <button key={it.key} type="button" onClick={function () { if (onSelect) onSelect(it.key); }}
            style={{ textAlign: 'left', cursor: 'pointer', padding: '12px 14px', borderRadius: 16, border: '1.5px solid ' + (on ? c : '#e8edf3'), background: on ? c + '12' : '#fff', boxShadow: on ? '0 6px 18px ' + c + '26' : '0 2px 10px rgba(10,34,64,0.05)', transition: 'all 0.15s', fontFamily: "'Inter', sans-serif", minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '1.35rem', fontWeight: 900, color: on ? c : '#0a2240', fontFamily: "'Plus Jakarta Sans', sans-serif", lineHeight: 1.1, overflowWrap: 'anywhere' }}>{it.value != null ? it.value : it.count}</span>
              {it.icon && <span style={{ width: 30, height: 30, borderRadius: 10, background: c + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem', flexShrink: 0 }}>{it.icon}</span>}
            </div>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', color: on ? c : '#64748b', marginTop: 5 }}>{it.label}</div>
            {it.sub && <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 2 }}>{it.sub}</div>}
          </button>
        );
      })}
    </div>
  );
}
