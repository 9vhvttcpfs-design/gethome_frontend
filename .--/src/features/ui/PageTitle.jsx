// One consistent heading for every dashboard tab: icon chip, title, one-line explanation.
const INFO = {
  'Agents': ['👥', 'Review, approve and manage every agent on GetHome.'],
  'Listings': ['🏠', 'All property listings and their status.'],
  'Transactions': ['💳', 'Payments and deposits moving through GetHome.'],
  'Deposits': ['🏦', 'Customer deposits waiting for confirmation.'],
  'Inspections': ['🔍', 'Customer inspection requests and how far they have got.'],
  'Inspection Fees': ['💰', 'Fees customers have paid for inspections.'],
  'SA Management': ['🧭', 'Service Agents: pay, coverage and status.'],
  'GHA Management': ['🏘️', 'Group Home Agents: their teams, pay and status.'],
  'Earnings': ['📈', 'What has been earned and what is waiting to be paid.'],
  'Staff Payments': ['💵', 'Pay your SAs and GHAs for the month.'],
  'Monthly History': ['🗓️', 'Month by month records. Past months never change.'],
  'Listing Verifications': ['✅', 'Properties checked in person by a GHA.'],
  'Staff Performance': ['🏆', 'How each SA and GHA is doing against their targets.'],
  'Inbox': ['✉️', 'Messages to and from your team.'],
  'App Settings': ['⚙️', 'Fees, pay rates, limits and contact details.'],
  'Agent Approval Workflow': ['👤', 'New agents waiting for you: send to a GHA, approve or reject.'],
  'Agent Listings': ['🏠', 'Listings posted by your agents.'],
  'Inspection Management': ['🔍', 'Assign customer inspections to your GHAs and confirm them.'],
  'My Agents': ['👥', 'Agents you onboarded and where they stand.'],
  'Profile & Settings': ['🙍', 'Your details, bank account and password.'],
};

export default function PageTitle({ title, subtitle, margin }) {
  const info = INFO[title] || ['📌', ''];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: margin == null ? '0 0 16px 0' : margin, minWidth: 0 }}>
      <div style={{ width: 42, height: 42, borderRadius: 13, background: 'linear-gradient(135deg,#0a2240,#12365f)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem', flexShrink: 0, boxShadow: '0 4px 12px rgba(10,34,64,0.18)' }}>{info[0]}</div>
      <div style={{ minWidth: 0 }}>
        <h2 style={{ color: '#0a2240', fontSize: '1.15rem', fontWeight: 800, margin: 0, lineHeight: 1.2, fontFamily: "'Plus Jakarta Sans', sans-serif", letterSpacing: '-0.2px' }}>{title}</h2>
        {(subtitle || info[1]) && <p style={{ margin: '2px 0 0', color: '#64748b', fontSize: '0.78rem', lineHeight: 1.35, fontFamily: "'Inter', sans-serif" }}>{subtitle || info[1]}</p>}
      </div>
    </div>
  );
}
