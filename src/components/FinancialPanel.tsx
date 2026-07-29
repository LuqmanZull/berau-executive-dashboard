import type { LiveSnapshot } from '../types';
import { formatNumber, formatRupiah } from '../lib/format';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface Props { snapshot: LiveSnapshot; }

export function FinancialPanel({ snapshot }: Props) {
  const variance = snapshot.finance.opex - snapshot.finance.budgetOpex;
  const variancePct = variance / snapshot.finance.budgetOpex * 100;
  const costStack = [
    ['Revenue nominal', formatRupiah(snapshot.finance.revenue), 'Nilai nominal penuh Rupiah · status Unverified'],
    ['OPEX period demo', formatRupiah(snapshot.finance.opex), `${variancePct >= 0 ? '+' : ''}${formatNumber(variancePct, 1)}% vs demo budget`],
    ['Operating cash flow demo', formatRupiah(snapshot.finance.operatingCashFlow), 'Illustrative stream berbasis dummy operasional'],
    ['Cost per ton demo', `Rp ${formatNumber(snapshot.finance.costPerTon, 2)}`, 'indikatif saja · bukan angka resmi'],
    ['Generation cost demo', `Rp ${formatNumber(snapshot.finance.costPerKwh, 2)}/kWh`, 'indikatif saja · bukan angka resmi'],
    ['DSCR demo', formatNumber(snapshot.finance.dscr, 2), 'tetap non-official sampai Approved'],
  ];

  return (
    <Panel title="Economic Viability" eyebrow="Interactive simulation preview" action={<StatusPill severity="warning">DEMO · UNVERIFIED</StatusPill>}>
      <div className="financial-value-grid financial-value-grid-3">
        {costStack.map(([label, value, note]) => <div className="financial-value" key={label}><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}
      </div>
      <div className="budget-variance-block">
        <div className="budget-line"><span>OPEX vs demo budget</span><strong>{formatRupiah(snapshot.finance.opex)} / {formatRupiah(snapshot.finance.budgetOpex)}</strong></div>
        <div className="budget-track"><span style={{ width: `${Math.min(100, snapshot.finance.opex / snapshot.finance.budgetOpex * 100)}%` }}/></div>
        <small className={variance > 0 ? 'text-critical' : 'text-normal'}>{variance > 0 ? `Over budget ${formatRupiah(variance)}` : `Under budget ${formatRupiah(Math.abs(variance))}`}</small>
      </div>
      <div className="financial-governance-grid">
        <div className="mini-kpi"><span>Financial source status</span><strong>2 Unverified</strong><small>CAPEX Rp 58.950.000 dan Revenue Rp 39.000.000</small></div>
        <div className="mini-kpi"><span>Official calculations</span><strong>Blocked</strong><small>NPV, IRR, DSCR, payback, margin resmi nonaktif</small></div>
        <div className="mini-kpi"><span>Workflow stage</span><strong>Submitted</strong><small>menunggu verifikasi Controller</small></div>
      </div>
      <div className="validation-warning"><strong>Official calculation gate remains active</strong><p>Kalkulasi resmi hanya boleh menggunakan input berstatus Approved atau Locked. Dummy operasional dipakai untuk menunjukkan bentuk dashboard, bukan basis keputusan investasi.</p></div>
      <div className="approval-flow">{['Draft', 'Submitted', 'Verified', 'Approved', 'Locked'].map((status, index) => <div className={`approval-step ${index <= 1 ? 'active' : ''}`} key={status}><span>{index + 1}</span><strong>{status}</strong></div>)}</div>
      <small className="approval-note">Segregation of duties tetap berlaku: Maker → Checker → Approver → Board approval untuk asumsi material.</small>
    </Panel>
  );
}
