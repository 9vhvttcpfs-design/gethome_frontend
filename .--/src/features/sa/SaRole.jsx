import { useEffect, useState, useCallback } from 'react';

// Service Agent role, salary and weekly reporting. SAs are salaried field operations / business development staff.
const API = import.meta.env.VITE_API_URL || 'https://gethome-backend-7ocr.onrender.com';
const card = { backgroundColor: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(10,34,64,0.06)', border: '1.5px solid #e2e8f0', padding: 16, marginBottom: 14 };
const input = { padding: '8px 10px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: '0.85rem', width: '100%', boxSizing: 'border-box' };
const label = { display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#374151', margin: '8px 0 3px' };
const btn = { padding: '9px 18px', border: 'none', borderRadius: 8, backgroundColor: '#0a2240', color: '#fff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' };
const money = function (n) { return '₦' + (Number(n) || 0).toLocaleString(); };

const RESPONSIBILITIES = [
  ['Customer acquisition', 'Find people looking to buy, rent, sell or book short-lets. Introduce GetHome and direct them to suitable agents on the platform.'],
  ['Property acquisition', 'Identify landlords, property owners, developers and short-let operators with properties to list on GetHome.'],
  ['Service-provider partnerships', 'Identify and onboard moving companies, cleaners, fumigators, interior decorators, solar installers and security-system providers.'],
  ['GHA supervision', 'Recruit GHAs when asked, monitor their activity, make sure they meet their onboarding targets and help resolve challenges in your location.'],
  ['Market research and reporting', 'Watch competing property platforms, spot opportunities, gather customer feedback and submit a weekly report.'],
];

function api(token, path, method, body) {
  return fetch(API + path, {
    method: method || 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: body ? JSON.stringify(body) : undefined,
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok) throw new Error(j.error || 'Request failed');
      return j;
    });
  });
}

export function SaRolePanel({ token }) {
  const [info, setInfo] = useState(null);
  const [reports, setReports] = useState([]);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const empty = { customers_found: '', properties_found: '', providers_onboarded: '', ghas_recruited: '', gha_issues: '', market_research: '', customer_feedback: '', summary: '' };
  const [form, setForm] = useState(empty);
  const set = function (k) { return function (e) { const v = e.target.value; setForm(function (f) { return Object.assign({}, f, { [k]: v }); }); }; };

  const load = useCallback(function () {
    api(token, '/api/sa/salary-progress').then(setInfo).catch(function () {});
    api(token, '/api/sa/weekly-reports').then(function (j) { setReports(j.reports || []); }).catch(function () {});
  }, [token]);
  useEffect(load, [load]);

  function submit() {
    setSaving(true); setMsg('');
    api(token, '/api/sa/weekly-report', 'POST', form)
      .then(function () { setMsg('Report saved for this week.'); setForm(empty); load(); })
      .catch(function (e) { setMsg('Error: ' + e.message); })
      .then(function () { setSaving(false); });
  }

  return (
    <div>
      <h2 style={{ color: '#0a2240', fontSize: '1.1rem', fontWeight: 800, margin: '0 0 6px 0' }}>My Role &amp; Reports</h2>
      <p style={{ margin: '0 0 14px 0', color: '#64748b', fontSize: '0.8rem' }}>Service Agent: Business Development, Field Operations &amp; Agent Management</p>

      {info && (
        <div style={card}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10 }}>
            {[
              ['MONTHLY SALARY', money(info.salary)],
              ['PAID THIS MONTH', money(info.salary_paid)],
              ['DUE', money(info.salary_due)],
              ['ACTIVE GHAs', String(info.active_ghas || 0)],
            ].map(function (x) {
              return (
                <div key={x[0]} style={{ backgroundColor: '#f8fafc', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.05em', color: '#64748b' }}>{x[0]}</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0a2240' }}>{x[1]}</div>
                </div>
              );
            })}
          </div>
          <p style={{ margin: '10px 0 0 0', fontSize: '0.76rem', color: '#64748b', lineHeight: 1.5 }}>
            Salary is paid on the 28th of every month, subject to meeting the company's performance requirements. There is no commission from GHA recruitment or GHA subscriptions.
            {' '}GHAs recruited this month: <strong>{info.ghas_recruited_this_month || 0}</strong> (target {info.gha_recruit_target || 0} when required). Weekly reports submitted this month: <strong>{info.reports_this_month || 0}</strong>.
          </p>
        </div>
      )}

      <div style={card}>
        <div style={{ fontWeight: 800, color: '#0a2240', marginBottom: 8 }}>Your responsibilities</div>
        {RESPONSIBILITIES.map(function (r, i) {
          return (
            <div key={r[0]} style={{ marginBottom: 8, fontSize: '0.8rem', color: '#374151', lineHeight: 1.45 }}>
              <strong style={{ color: '#0a2240' }}>{i + 1}. {r[0]}.</strong> {r[1]}
            </div>
          );
        })}
        <div style={{ fontSize: '0.74rem', color: '#92400e', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 10px', marginTop: 6 }}>
          Failure to meet the minimum performance requirements may result in a performance review or termination.
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 800, color: '#0a2240', marginBottom: 4 }}>Weekly report</div>
        <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: 6 }}>Submitting again in the same week updates that week's report.</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8 }}>
          {[['customers_found', 'Customers found'], ['properties_found', 'Properties / owners found'], ['providers_onboarded', 'Service providers onboarded'], ['ghas_recruited', 'GHAs recruited']].map(function (f) {
            return (
              <div key={f[0]}>
                <label style={label}>{f[1]}</label>
                <input type="number" min="0" style={input} value={form[f[0]]} onChange={set(f[0])} />
              </div>
            );
          })}
        </div>
        {[['summary', 'Summary of the week *'], ['gha_issues', 'GHA activity and challenges'], ['market_research', 'Competitors and opportunities'], ['customer_feedback', 'Customer feedback']].map(function (f) {
          return (
            <div key={f[0]}>
              <label style={label}>{f[1]}</label>
              <textarea rows={f[0] === 'summary' ? 3 : 2} style={Object.assign({}, input, { resize: 'vertical' })} value={form[f[0]]} onChange={set(f[0])} />
            </div>
          );
        })}
        {msg && <div style={{ margin: '8px 0 0 0', fontSize: '0.8rem', fontWeight: 600, color: msg.startsWith('Error') ? '#b91c1c' : '#166534' }}>{msg}</div>}
        <button style={Object.assign({}, btn, { marginTop: 10, opacity: saving ? 0.6 : 1 })} disabled={saving} onClick={submit}>{saving ? 'Saving…' : 'Submit weekly report'}</button>
      </div>

      {reports.length > 0 && (
        <div style={card}>
          <div style={{ fontWeight: 800, color: '#0a2240', marginBottom: 8 }}>Past reports</div>
          {reports.map(function (r) {
            return (
              <div key={r.id} style={{ borderTop: '1px solid #f1f5f9', padding: '8px 0', fontSize: '0.78rem', color: '#374151' }}>
                <div style={{ fontWeight: 700, color: '#0a2240' }}>Week of {r.week_start}</div>
                <div style={{ color: '#64748b' }}>{r.customers_found} customers · {r.properties_found} properties · {r.providers_onboarded} providers · {r.ghas_recruited} GHAs</div>
                <div style={{ marginTop: 2 }}>{r.summary}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Admin: every SA's weekly reports.
export function AdminSaReports({ token }) {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');
  useEffect(function () {
    api(token, '/api/admin/sa-weekly-reports').then(function (j) { setRows(j.reports || []); }).catch(function (e) { setMsg(e.message); });
  }, [token]);
  return (
    <div>
      <h2 style={{ color: '#0a2240', fontSize: '1.1rem', fontWeight: 800, margin: '0 0 14px 0' }}>SA Weekly Reports</h2>
      {msg && <div style={{ color: '#b91c1c', fontSize: '0.82rem', marginBottom: 8 }}>{msg}</div>}
      {!msg && rows.length === 0 && <div style={Object.assign({}, card, { color: '#64748b' })}>No weekly reports yet.</div>}
      {rows.map(function (r) {
        return (
          <div key={r.id} style={card}>
            <div style={{ fontWeight: 800, color: '#0a2240' }}>{r.sa_code} {r.sa_name} <span style={{ fontWeight: 600, color: '#64748b', fontSize: '0.75rem' }}>· week of {r.week_start}</span></div>
            <div style={{ color: '#64748b', fontSize: '0.78rem', margin: '3px 0' }}>{r.customers_found} customers · {r.properties_found} properties · {r.providers_onboarded} providers · {r.ghas_recruited} GHAs recruited</div>
            <div style={{ fontSize: '0.8rem', color: '#374151' }}>{r.summary}</div>
            {r.gha_issues && <div style={{ fontSize: '0.76rem', color: '#374151', marginTop: 4 }}><strong>GHAs:</strong> {r.gha_issues}</div>}
            {r.market_research && <div style={{ fontSize: '0.76rem', color: '#374151', marginTop: 2 }}><strong>Market:</strong> {r.market_research}</div>}
            {r.customer_feedback && <div style={{ fontSize: '0.76rem', color: '#374151', marginTop: 2 }}><strong>Feedback:</strong> {r.customer_feedback}</div>}
          </div>
        );
      })}
    </div>
  );
}

// ── Referral links an SA shares to bring in agents and service providers ──
export function SaReferralLinks({ code }) {
  const [copied, setCopied] = useState('');
  if (!code) return null;
  const items = [
    { key: 'agent', title: '🏠 Agent referral link', note: 'Agents who register through this link are attached to you, and appear in your Agents tab for assigning to a GHA.',
      url: 'https://trygethome.online/?ref=' + code + '&role=agent',
      wa: 'Join GetHome as a verified property agent. List your properties, get them verified and reach serious buyers and renters. Register here: ' },
    { key: 'provider', title: '🛠️ Service provider link', note: 'Movers, cleaners and fumigators who join through this link are recorded as yours.',
      url: 'https://trygethome.online/?join=provider&ref=' + code,
      wa: 'Get more jobs on GetHome Services: moving, cleaning and fumigation. Register as a service provider here: ' },
  ];
  function copy(k, url) {
    try { navigator.clipboard.writeText(url); } catch (e) { /* ignore */ }
    setCopied(k); setTimeout(function () { setCopied(''); }, 2000);
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12, marginBottom: 18 }}>
      {items.map(function (it) {
        return (
          <div key={it.key} style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 16, padding: '14px 18px' }}>
            <div style={{ fontSize: '0.8rem', color: '#1e40af', fontWeight: 800, marginBottom: 2 }}>{it.title}</div>
            <div style={{ fontSize: '0.72rem', color: '#475569', marginBottom: 8 }}>{it.note}</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.74rem', color: '#0a2240', fontFamily: 'monospace', background: '#fff', padding: '7px 10px', borderRadius: 8, border: '1px solid #e2e8f0', flex: 1, minWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.url}</span>
              <button type="button" onClick={function () { copy(it.key, it.url); }} style={{ padding: '7px 14px', background: copied === it.key ? '#27ae60' : '#0a2240', color: '#fff', border: 'none', borderRadius: 8, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>{copied === it.key ? '✓ Copied' : 'Copy'}</button>
              <button type="button" onClick={function () { window.open('https://wa.me/?text=' + encodeURIComponent(it.wa + it.url), '_blank'); }} style={{ padding: '7px 14px', background: '#25D366', color: '#fff', border: 'none', borderRadius: 8, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>WhatsApp</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function authedFetch(token, path, method, body) {
  return fetch(API + path, {
    method: method || 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: body ? JSON.stringify(body) : undefined,
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; });
  });
}

// Loads every GHA's activity and challenges for the SA's "My GHAs" tab
export function useGhaWatch(token, active) {
  const [data, setData] = useState({ activity: {}, challenges: [], month: '' });
  const load = useCallback(function () {
    if (!token) return;
    Promise.all([
      authedFetch(token, '/api/sa/gha-activity').catch(function () { return { activity: {}, month: '' }; }),
      authedFetch(token, '/api/sa/challenges').catch(function () { return { challenges: [] }; }),
    ]).then(function (r) { setData({ activity: r[0].activity || {}, month: r[0].month || '', challenges: r[1].challenges || [] }); });
  }, [token]);
  useEffect(function () {
    if (!active) return undefined;
    load();
    const t = setInterval(load, 60000);
    return function () { clearInterval(t); };
  }, [active, load]);
  return Object.assign({ reload: load }, data);
}

function ago(iso) {
  if (!iso) return 'Never logged in';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'Active today' : d === 1 ? 'Last active yesterday' : 'Last active ' + d + ' days ago';
}

// Activity summary + message + challenges for one GHA on the SA's team
export function GhaWatch({ token, gha, activity, challenges, reload }) {
  const a = activity || {};
  const mine = (challenges || []).filter(function (c) { return c.gha_id === gha.id; });
  const open = mine.filter(function (c) { return c.status !== 'resolved'; });
  const [panel, setPanel] = useState('');
  const [text, setText] = useState('');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  function send() {
    if (!text.trim()) { setMsg('Write a message first.'); return; }
    setBusy(true);
    authedFetch(token, '/api/staff/send-message', 'POST', { recipient_type: 'GHA', recipient_id: gha.id, subject: subject.trim() || 'Message from your SA', message: text.trim(), message_type: 'general' })
      .then(function () { setMsg('Message sent.'); setText(''); setSubject(''); })
      .catch(function (e) { setMsg('Error: ' + e.message); })
      .then(function () { setBusy(false); });
  }
  function escalate(c) {
    authedFetch(token, '/api/sa/challenges/' + c.id + '/escalate', 'POST', { note: notes[c.id] || '' })
      .then(function () { setMsg('Sent to GetHome admin.'); reload(); })
      .catch(function (e) { setMsg('Error: ' + e.message); });
  }
  function resolve(c) {
    authedFetch(token, '/api/sa/challenges/' + c.id + '/resolve', 'POST', { note: notes[c.id] || '' })
      .then(function () { setMsg('Challenge resolved.'); reload(); })
      .catch(function (e) { setMsg('Error: ' + e.message); });
  }
  const chip = function (v, l, c) { return <span style={{ fontSize: '0.7rem', padding: '3px 9px', borderRadius: 20, fontWeight: 700, backgroundColor: c + '14', color: c, border: '1px solid ' + c + '33' }}>{v} {l}</span>; };
  const tab = function (k, l) { return <button type="button" onClick={function () { setPanel(panel === k ? '' : k); setMsg(''); }} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid ' + (panel === k ? '#0a2240' : '#cbd5e1'), backgroundColor: panel === k ? '#0a2240' : '#fff', color: panel === k ? '#fff' : '#0a2240', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>{l}</button>; };

  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed #e2e8f0' }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: '0.72rem', color: a.last_login ? '#475569' : '#b45309', fontWeight: 600 }}>{ago(a.last_login)}</span>
        {chip(a.agents_total || 0, 'agents', '#0a2240')}
        {chip(a.onboarded_this_month || 0, 'onboarded this month', '#27ae60')}
        {chip(a.subscribed_this_month || 0, 'subscribed', '#8b5cf6')}
        {chip((a.inspections_done || 0) + '/' + (a.inspections_month || 0), 'inspections', '#1e40af')}
        {a.agents_pending > 0 && chip(a.agents_pending, 'pending', '#f59e0b')}
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {tab('message', '✉️ Message')}
        {tab('challenges', '⚠️ Challenges' + (open.length ? ' (' + open.length + ')' : ''))}
      </div>
      {msg && <p style={{ margin: '8px 0 0', fontSize: '0.78rem', fontWeight: 600, color: msg.startsWith('Error') ? '#b91c1c' : '#166534' }}>{msg}</p>}
      {panel === 'message' && (
        <div style={{ marginTop: 8 }}>
          <input style={input} placeholder="Subject (optional)" value={subject} onChange={function (e) { setSubject(e.target.value); }} />
          <textarea style={Object.assign({}, input, { marginTop: 6, minHeight: 70, fontFamily: 'inherit' })} placeholder={'Message to ' + (gha.full_name || 'this GHA')} value={text} onChange={function (e) { setText(e.target.value); }} />
          <button type="button" disabled={busy} onClick={send} style={Object.assign({}, btn, { marginTop: 6, backgroundColor: busy ? '#94a3b8' : '#22c55e' })}>{busy ? 'Sending…' : 'Send message'}</button>
        </div>
      )}
      {panel === 'challenges' && (
        <div style={{ marginTop: 8 }}>
          {!mine.length && <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>No challenges raised by this GHA.</p>}
          {mine.map(function (c) {
            return (
              <div key={c.id} style={{ border: '1px solid ' + (c.status === 'resolved' ? '#bbf7d0' : c.status === 'escalated' ? '#fecaca' : '#fde68a'), backgroundColor: c.status === 'resolved' ? '#f0fdf4' : c.status === 'escalated' ? '#fef2f2' : '#fffbeb', borderRadius: 10, padding: '10px 12px', marginBottom: 8 }}>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#0a2240' }}>{c.title} <span style={{ fontWeight: 600, fontSize: '0.7rem', color: c.status === 'resolved' ? '#166534' : c.status === 'escalated' ? '#b91c1c' : '#b45309' }}>· {c.status === 'escalated' ? 'with GetHome admin' : c.status}</span></div>
                {c.details && <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 2 }}>{c.details}</div>}
                <div style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: 2 }}>{new Date(c.created_at).toLocaleString()}</div>
                {c.status !== 'resolved' ? (
                  <div style={{ marginTop: 6 }}>
                    <input style={input} placeholder="Note (what was done to fix it, or why admin must step in)" value={notes[c.id] || ''} onChange={function (e) { const v = e.target.value; setNotes(function (n) { return Object.assign({}, n, { [c.id]: v }); }); }} />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                      <button type="button" onClick={function () { resolve(c); }} style={Object.assign({}, btn, { backgroundColor: '#22c55e' })}>Mark resolved</button>
                      {c.status === 'open' && <button type="button" onClick={function () { escalate(c); }} style={Object.assign({}, btn, { backgroundColor: '#b91c1c' })}>Can't handle it: send to admin</button>}
                    </div>
                  </div>
                ) : c.resolution_note ? <div style={{ fontSize: '0.76rem', color: '#166534', marginTop: 4 }}>Resolution: {c.resolution_note}</div> : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// GHA side: raise a challenge to your SA and see the answers
export function GhaChallenges({ token }) {
  const [list, setList] = useState([]);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [msg, setMsg] = useState('');
  const load = useCallback(function () { authedFetch(token, '/api/gha/challenges').then(function (j) { setList(j.challenges || []); }).catch(function () {}); }, [token]);
  useEffect(function () { load(); }, [load]);
  function submit() {
    if (!title.trim()) { setMsg('Error: say what the challenge is.'); return; }
    authedFetch(token, '/api/gha/challenges', 'POST', { title: title.trim(), details: details.trim() })
      .then(function () { setMsg('Sent to your SA.'); setTitle(''); setDetails(''); load(); })
      .catch(function (e) { setMsg('Error: ' + e.message); });
  }
  return (
    <div>
      <h2 style={{ color: '#0a2240', fontSize: '1.1rem', fontWeight: 800, margin: '0 0 6px' }}>Challenges</h2>
      <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: '0.8rem' }}>Stuck on something? Tell your SA here. They will be notified and will mark it resolved when it is fixed.</p>
      <div style={card}>
        <input style={input} placeholder="What is the challenge?" value={title} onChange={function (e) { setTitle(e.target.value); }} />
        <textarea style={Object.assign({}, input, { marginTop: 6, minHeight: 70, fontFamily: 'inherit' })} placeholder="Give more detail (optional)" value={details} onChange={function (e) { setDetails(e.target.value); }} />
        <button type="button" onClick={submit} style={Object.assign({}, btn, { marginTop: 8, backgroundColor: '#22c55e' })}>Send to my SA</button>
        {msg && <p style={{ margin: '8px 0 0', fontSize: '0.8rem', fontWeight: 600, color: msg.startsWith('Error') ? '#b91c1c' : '#166534' }}>{msg}</p>}
      </div>
      {list.map(function (c) {
        return (
          <div key={c.id} style={Object.assign({}, card, { borderColor: c.status === 'resolved' ? '#bbf7d0' : c.status === 'escalated' ? '#fecaca' : '#fde68a' })}>
            <div style={{ fontWeight: 700, color: '#0a2240', fontSize: '0.88rem' }}>{c.title} <span style={{ fontWeight: 600, fontSize: '0.72rem', color: c.status === 'open' ? '#b45309' : '#166534' }}>· {c.status === 'open' ? 'waiting for your SA' : c.status === 'escalated' ? 'sent to GetHome admin' : 'resolved'}</span></div>
            {c.details && <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>{c.details}</div>}
            {c.resolution_note && <div style={{ fontSize: '0.8rem', color: '#166534', marginTop: 4 }}>Answer: {c.resolution_note}</div>}
            <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 4 }}>{new Date(c.created_at).toLocaleString()}</div>
          </div>
        );
      })}
    </div>
  );
}

// SA Overview alert: how many challenges from GHAs still need attention
export function SaOpenChallenges({ token, onOpen }) {
  const [n, setN] = useState(0);
  const [esc, setEsc] = useState(0);
  useEffect(function () {
    let on = true;
    function load() { authedFetch(token, '/api/sa/challenges').then(function (j) { if (!on) return; const l = j.challenges || []; setN(l.filter(function (c) { return c.status === 'open'; }).length); setEsc(l.filter(function (c) { return c.status === 'escalated'; }).length); }).catch(function () {}); }
    load(); const t = setInterval(load, 60000);
    return function () { on = false; clearInterval(t); };
  }, [token]);
  if (!n && !esc) return null;
  return (
    <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 16, padding: '12px 18px', marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <div>
        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#92400e' }}>⚠️ {n} open challenge{n === 1 ? '' : 's'} from your GHAs</div>
        {esc > 0 && <div style={{ fontSize: '0.74rem', color: '#78350f' }}>{esc} sent on to GetHome admin</div>}
      </div>
      <button type="button" onClick={onOpen} style={{ padding: '8px 14px', borderRadius: 10, border: 'none', backgroundColor: '#0a2240', color: '#fff', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>Open My GHAs</button>
    </div>
  );
}

// Admin: challenges the SAs could not handle (and any still open)
export function AdminChallenges({ token }) {
  const [list, setList] = useState([]);
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState('');
  const load = useCallback(function () { authedFetch(token, '/api/admin/challenges').then(function (j) { setList(j.challenges || []); }).catch(function () {}); }, [token]);
  useEffect(function () { load(); }, [load]);
  const esc = list.filter(function (c) { return c.status === 'escalated'; });
  if (!esc.length) return null;
  function resolve(c) {
    authedFetch(token, '/api/admin/challenges/' + c.id + '/resolve', 'POST', { note: notes[c.id] || '' })
      .then(function () { setMsg('Resolved. The GHA and SA were told.'); load(); })
      .catch(function (e) { setMsg('Error: ' + e.message); });
  }
  return (
    <div style={Object.assign({}, card, { borderColor: '#fecaca', backgroundColor: '#fef2f2' })}>
      <h3 style={{ margin: '0 0 8px', color: '#b91c1c', fontSize: '0.95rem', fontWeight: 800 }}>Escalated challenges ({esc.length})</h3>
      {msg && <p style={{ margin: '0 0 8px', fontSize: '0.8rem', fontWeight: 600, color: msg.startsWith('Error') ? '#b91c1c' : '#166534' }}>{msg}</p>}
      {esc.map(function (c) {
        return (
          <div key={c.id} style={{ backgroundColor: '#fff', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 12px', marginBottom: 8 }}>
            <div style={{ fontWeight: 700, color: '#0a2240', fontSize: '0.86rem' }}>{c.title}</div>
            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>From {c.gha_name || c.gha_code} ({c.gha_code}) · SA {c.sa_name || c.sa_code} ({c.sa_code})</div>
            {c.details && <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 3 }}>{c.details}</div>}
            {c.escalation_note && <div style={{ fontSize: '0.78rem', color: '#92400e', marginTop: 3 }}>SA note: {c.escalation_note}</div>}
            <input style={Object.assign({}, input, { marginTop: 6 })} placeholder="What was done (the GHA and SA will see this)" value={notes[c.id] || ''} onChange={function (e) { const v = e.target.value; setNotes(function (n) { return Object.assign({}, n, { [c.id]: v }); }); }} />
            <button type="button" onClick={function () { resolve(c); }} style={Object.assign({}, btn, { marginTop: 6, backgroundColor: '#22c55e' })}>Mark resolved</button>
          </div>
        );
      })}
    </div>
  );
}
