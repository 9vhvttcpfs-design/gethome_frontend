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
