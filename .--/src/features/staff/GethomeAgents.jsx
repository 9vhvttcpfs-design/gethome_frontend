import { useEffect, useState, useCallback } from 'react';
import { API, GREEN, NAVY, card, input, btn, btnSec, btnGhost, fmtDate } from '../outreach/shared';

// Admin tab: agents GetHome hires. They list under GetHome's own agency account (same RC number)
// and share the agency fee on sales. The server enforces admin-only access and the split.

const naira = (n) => '₦' + Math.round(parseFloat(n) || 0).toLocaleString('en-NG');

export default function GethomeAgents() {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone: '' });
  const [agencyEmail, setAgencyEmail] = useState('');
  const [split, setSplit] = useState('50');
  const [open, setOpen] = useState(null);
  const [sales, setSales] = useState([]);

  const call = useCallback(function (path, method, body) {
    return fetch(API + '/api/admin/gethome-agents' + path, {
      method: method || 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('gh_token') },
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || 'Request failed (' + r.status + ')');
        return j;
      });
    });
  }, []);

  const load = useCallback(function () {
    call('').then(function (j) { setData(j); setSplit(String(j.split_pct)); }).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }, [call]);
  useEffect(load, [load]);

  function run(fn, okText) {
    setBusy(true); setMsg(null);
    return fn().then(function () { if (okText) setMsg({ text: okText }); load(); })
      .catch(function (e) { setMsg({ err: true, text: e.message }); })
      .finally(function () { setBusy(false); });
  }

  function create(e) {
    e.preventDefault();
    run(function () { return call('', 'POST', form).then(function () { setForm({ full_name: '', email: '', password: '', phone: '' }); }); }, 'Agent account created. They can log in now.');
  }
  function saveAgency() { run(function () { return call('/config', 'POST', { agency_email: agencyEmail }); }, 'GetHome agency account saved.'); }
  function saveSplit() { run(function () { return call('/config', 'POST', { split_pct: split }); }, 'Agent share saved. It applies to future sales.'); }
  function toggle(a) { run(function () { return call('/' + a.id + '/status', 'POST', { active: a.status !== 'approved' }); }, a.status === 'approved' ? 'Agent suspended.' : 'Agent reactivated.'); }
  function resetPw(a) {
    const pw = window.prompt('New password for ' + a.full_name + ' (min 8 characters):');
    if (!pw) return;
    run(function () { return call('/' + a.id + '/password', 'POST', { password: pw }); }, 'Password changed.');
  }
  function showSales(a) {
    if (open === a.id) { setOpen(null); return; }
    setOpen(a.id); setSales([]);
    call('/' + a.id + '/sales').then(setSales).catch(function (e) { setMsg({ err: true, text: e.message }); });
  }
  function markPaid(p, agentId) {
    run(function () {
      return fetch(API + '/api/admin/mark-staff-commission-paid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('gh_token') },
        body: JSON.stringify({ property_id: p.id }),
      }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Failed'); }); })
        .then(function () { return call('/' + agentId + '/sales').then(setSales); });
    }, 'Marked as paid.');
  }

  const agency = data && data.agency;
  const agents = (data && data.agents) || [];

  return (
    <div>
      <h2 style={{ color: NAVY, fontSize: '1rem', fontWeight: 800, margin: '0 0 12px' }}>GetHome Agents</h2>
      {msg && <div style={{ padding: 10, borderRadius: 8, marginBottom: 10, fontSize: '0.82rem', fontWeight: 600, background: msg.err ? '#fef2f2' : '#f0fff4', color: msg.err ? '#b91c1c' : '#166534' }}>{msg.text}</div>}

      <div style={card}>
        <div style={{ fontWeight: 800, color: NAVY, marginBottom: 6 }}>Settings</div>
        <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: '#64748b' }}>
          Agency account: <strong>{agency ? agency.agency_name + (agency.cac_number ? ' (RC ' + agency.cac_number + ')' : '') : 'not set'}</strong>
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <input style={{ ...input, flex: '1 1 220px', width: 'auto' }} placeholder="GetHome agency account email" value={agencyEmail} onChange={function (e) { setAgencyEmail(e.target.value); }} />
          <button style={btnSec} disabled={busy || !agencyEmail} onClick={saveAgency}>Set agency account</button>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', color: '#334155' }}>Agent's share of agency fee</span>
          <input style={{ ...input, width: 80 }} type="number" min="0" max="100" value={split} onChange={function (e) { setSplit(e.target.value); }} />
          <span style={{ fontSize: '0.8rem' }}>%</span>
          <button style={btn} disabled={busy} onClick={saveSplit}>Save</button>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>GetHome keeps the rest. Subscribing agents stay on 2.5%.</span>
        </div>
      </div>

      <form onSubmit={create} style={card}>
        <div style={{ fontWeight: 800, color: NAVY, marginBottom: 8 }}>Add a GetHome agent</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 8, marginBottom: 10 }}>
          <input style={input} required placeholder="Full name" value={form.full_name} onChange={function (e) { setForm({ ...form, full_name: e.target.value }); }} />
          <input style={input} required type="email" placeholder="Email" value={form.email} onChange={function (e) { setForm({ ...form, email: e.target.value }); }} />
          <input style={input} required type="text" minLength={8} placeholder="Password (min 8)" value={form.password} onChange={function (e) { setForm({ ...form, password: e.target.value }); }} />
          <input style={input} placeholder="Phone (optional)" value={form.phone} onChange={function (e) { setForm({ ...form, phone: e.target.value }); }} />
        </div>
        <button style={btn} type="submit" disabled={busy}>{busy ? 'Working…' : 'Create account'}</button>
        <span style={{ marginLeft: 10, fontSize: '0.72rem', color: '#94a3b8' }}>Unlimited uploads, listed under the GetHome agency.</span>
      </form>

      {!data && !msg && <p style={{ color: '#94a3b8' }}>Loading…</p>}
      {agents.map(function (a) {
        return (
          <div key={a.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 800, color: NAVY }}>{a.full_name} {a.status !== 'approved' && <span style={{ color: '#b91c1c', fontSize: '0.7rem' }}>SUSPENDED</span>}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{a.email}{a.phone ? ' · ' + a.phone : ''} · added {fmtDate(a.created_at)}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={btnGhost} onClick={function () { showSales(a); }}>{open === a.id ? 'Hide sales' : 'Sales'}</button>
                <button style={btnGhost} onClick={function () { resetPw(a); }}>Reset password</button>
                <button style={btnGhost} onClick={function () { toggle(a); }}>{a.status === 'approved' ? 'Suspend' : 'Reactivate'}</button>
              </div>
            </div>
            <div style={{ marginTop: 8, fontSize: '0.78rem', color: a.account_number ? '#166534' : '#b45309', fontWeight: 600 }}>
              {a.account_number ? '🏦 ' + a.bank_name + ' · ' + a.account_number + ' · ' + a.account_name : 'No account details yet. The agent adds them in their portal under bank details.'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))', gap: 8, marginTop: 10 }}>
              {[['Listings', a.listings], ['Sold', a.sold_count], ['Agent earned', naira(a.earned)], ['Paid out', naira(a.paid)], ['Owed to agent', naira(a.owed)], ['GetHome share', naira(a.gethome_share)]].map(function (s) {
                return <div key={s[0]} style={{ background: '#f4f5f7', borderRadius: 10, padding: 8 }}><div style={{ fontWeight: 800, color: s[0] === 'Owed to agent' && a.owed > 0 ? '#b45309' : NAVY }}>{s[1]}</div><div style={{ fontSize: '0.7rem', color: '#64748b' }}>{s[0]}</div></div>;
              })}
            </div>
            {open === a.id && (
              <div style={{ marginTop: 10, overflowX: 'auto' }}>
                {!sales.length ? <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>No sales yet.</p> : (
                  <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.78rem' }}>
                    <thead><tr>{['Property', 'Sold', 'Agency fee', 'Split', 'Agent share', 'GetHome', ''].map(function (h) { return <th key={h} style={{ textAlign: 'left', padding: 6, borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>{h}</th>; })}</tr></thead>
                    <tbody>{sales.map(function (p) {
                      return (
                        <tr key={p.id}>
                          <td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{p.title}</td>
                          <td style={{ padding: 6, borderBottom: '1px solid #f1f5f9', whiteSpace: 'nowrap' }}>{p.sold_at ? new Date(p.sold_at).toLocaleDateString() : ''}</td>
                          <td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{naira(p.agency_fee)}</td>
                          <td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{p.staff_split_pct}%</td>
                          <td style={{ padding: 6, borderBottom: '1px solid #f1f5f9', fontWeight: 700 }}>{naira(p.staff_commission_amount)}</td>
                          <td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>{naira(p.commission_amount)}</td>
                          <td style={{ padding: 6, borderBottom: '1px solid #f1f5f9' }}>
                            {p.staff_commission_paid ? <span style={{ color: GREEN, fontWeight: 800 }}>PAID</span> : <button style={btn} disabled={busy} onClick={function () { markPaid(p, a.id); }}>Mark paid</button>}
                          </td>
                        </tr>
                      );
                    })}</tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        );
      })}
      {data && !agents.length && <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No GetHome agents yet.</p>}
    </div>
  );
}
