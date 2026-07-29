import type { CoverageThreshold, LiveSnapshot, Severity } from '../types';
import { daysToDate, formatNumber } from '../lib/format';
import { Icon } from './Icon';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface CoveragePanelProps {
  thresholds: CoverageThreshold[];
  snapshot: LiveSnapshot;
  onConfigure: () => void;
}

function getCoverageStatus(days: number, thresholds: CoverageThreshold[]) {
  return thresholds.find((item) => days >= item.minDays && (item.maxDays === null || days <= item.maxDays)) ?? thresholds[0];
}

export function CoveragePanel({ thresholds, snapshot, onConfigure }: CoveragePanelProps) {
  const status = getCoverageStatus(snapshot.coverage.official, thresholds);
  const horizon = (days: number) => {
    const projected = snapshot.stock.usable + snapshot.stock.incoming - snapshot.consumption.stress * days;
    return { value: projected, severity: projected < 0 ? 'critical' as Severity : projected < snapshot.consumption.stress * 7 ? 'warning' as Severity : 'normal' as Severity };
  };
  const stockRows = [
    ['Accepted Physical Stock', snapshot.stock.accepted],
    ['Reserved Stock', snapshot.stock.reserved],
    ['Committed Stock', snapshot.stock.committed],
    ['Accepted & Usable Stock', snapshot.stock.usable],
    ['Conditional / Hold Stock', snapshot.stock.hold],
    ['Rework Stock', snapshot.stock.rework],
    ['Rejected Stock', snapshot.stock.rejected],
    ['Confirmed Incoming Stock', snapshot.stock.incoming],
  ] as const;

  const nextAction = status.action;
  const incomingCoverage = (snapshot.stock.usable + snapshot.stock.incoming) / snapshot.consumption.stress;
  const supplyBalance30 = snapshot.stock.usable + snapshot.stock.incoming - snapshot.consumption.stress * 30;

  return (
    <Panel title="Feedstock Security" eyebrow="Primary leading indicator" action={<button className="ghost-button" onClick={onConfigure}><Icon name="edit" size={15}/> Threshold</button>} className="coverage-panel">
      <div className="coverage-summary-grid">
        <div className={`coverage-main-card coverage-${status.severity}`}>
          <div className="coverage-title-line">
            <div>
              <span className="coverage-main-label">Official Risk Coverage</span>
              <small>MIN(planned, actual run-rate, stress)</small>
            </div>
            <StatusPill severity={status.severity}>{status.label.toUpperCase()}</StatusPill>
          </div>
          <div className="coverage-number">{formatNumber(snapshot.coverage.official, 2)}<span>hari</span></div>
          <div className="coverage-stockout"><Icon name="calendar" size={16}/><span>Projected stock-out setelah incoming: <strong>{daysToDate(snapshot.coverage.projectedStockoutDays, snapshot.timestamp)}</strong></span></div>
          <div className="coverage-horizons">
            {[7, 30, 90].map((days) => {
              const item = horizon(days);
              return <div key={days} className="horizon-card"><span>{days} Hari</span><strong className={`text-${item.severity}`}>{item.value >= 0 ? 'Cukup' : 'Defisit'}</strong><small>{item.value >= 0 ? `${formatNumber(item.value)} ton tersisa` : `${formatNumber(Math.abs(item.value))} ton gap`}</small></div>;
            })}
          </div>
          <div className="coverage-action-box">
            <div>
              <span className="summary-eyebrow">Next board action</span>
              <strong>{nextAction}</strong>
            </div>
            <small>Coverage dengan incoming tervalidasi: {formatNumber(incomingCoverage, 2)} hari · Gap 30 hari: {supplyBalance30 >= 0 ? `surplus ${formatNumber(supplyBalance30)} ton` : `defisit ${formatNumber(Math.abs(supplyBalance30))} ton`}</small>
          </div>
        </div>
        <div className="stock-breakdown">
          {stockRows.map(([label, value]) => <div className="stock-row" key={label}><span>{label}</span><strong>{formatNumber(value)} <small>ton</small></strong></div>)}
          <div className="stock-row stock-row-formula"><span>Usable Stock Formula</span><strong>{formatNumber(snapshot.stock.accepted)} - {formatNumber(snapshot.stock.reserved)} - {formatNumber(snapshot.stock.committed)}</strong></div>
        </div>
      </div>
      <div className="coverage-methods">
        <div className="method-card"><span>Planned Coverage</span><strong>{formatNumber(snapshot.coverage.planned, 2)} hari</strong><small>{formatNumber(snapshot.consumption.planned)} ton/hari · approved schedule</small></div>
        <div className="method-card"><span>Actual Run Rate</span><strong>{formatNumber(snapshot.coverage.actual, 2)} hari</strong><small>{formatNumber(snapshot.consumption.actualRunRate)} ton/hari · rolling 30 valid days</small></div>
        <div className="method-card"><span>Stress Coverage</span><strong>{formatNumber(snapshot.coverage.stress, 2)} hari</strong><small>{formatNumber(snapshot.consumption.stress)} ton/hari · MAX(plan, P90)</small></div>
      </div>
      <div className="coverage-mini-grid">
        <div className="mini-kpi"><span>Usable stock share</span><strong>{formatNumber(snapshot.stock.usable / snapshot.stock.accepted * 100, 1)}%</strong><small>dari accepted physical stock</small></div>
        <div className="mini-kpi"><span>Conditional stock</span><strong>{formatNumber(snapshot.stock.hold, 0)} ton</strong><small>tidak masuk coverage resmi</small></div>
        <div className="mini-kpi"><span>Incoming validated</span><strong>{formatNumber(snapshot.stock.incoming, 0)} ton</strong><small>hanya untuk forecast horizon</small></div>
      </div>
      <div className="threshold-strip" aria-label="Konfigurasi coverage">
        {thresholds.map((threshold) => <div key={threshold.code} className={`threshold-segment threshold-${threshold.severity} ${threshold.code === status.code ? 'active' : ''}`}><strong>{threshold.maxDays === null ? '≥90' : threshold.code === 'critical' ? '<7' : `${Math.ceil(threshold.minDays)}–${Math.floor(threshold.maxDays)}`}</strong><span>{threshold.label}</span></div>)}
      </div>
    </Panel>
  );
}
