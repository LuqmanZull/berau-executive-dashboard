import type { LiveSnapshot } from '../types';
import { formatNumber } from '../lib/format';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface Props { snapshot: LiveSnapshot; }

export function EquipmentPanel({ snapshot }: Props) {
  const ranked = [...snapshot.equipment].sort((a, b) => (b.bottleneckLoss + (100 - b.health) * 0.02) - (a.bottleneckLoss + (100 - a.health) * 0.02));
  const top = ranked[0];
  const warningCount = ranked.filter((item) => item.status !== 'Running').length;

  return (
    <Panel title="Bottleneck & Equipment Health" eyebrow="Critical asset watch">
      <div className="coverage-mini-grid equipment-summary-grid">
        <div className="mini-kpi"><span>Primary bottleneck</span><strong>{top.name}</strong><small>{formatNumber(top.bottleneckLoss, 2)} ton/jam equivalent loss</small></div>
        <div className="mini-kpi"><span>Assets under watch</span><strong>{warningCount} unit</strong><small>warning / trip / standby</small></div>
        <div className="mini-kpi"><span>Total monitored downtime</span><strong>{formatNumber(ranked.reduce((sum, item) => sum + item.downtimeMin, 0), 0)} min</strong><small>akumulasi pada aset kritis</small></div>
      </div>
      <div className="equipment-grid">
        {ranked.map((equipment) => <article className="equipment-card" key={equipment.id}>
          <div className="equipment-card-head"><div><small>{equipment.id} · {equipment.area}</small><strong>{equipment.name}</strong></div><StatusPill severity={equipment.status === 'Running' ? 'normal' : equipment.status === 'Trip' ? 'critical' : equipment.status === 'Warning' ? 'warning' : 'info'} compact>{equipment.status}</StatusPill></div>
          <div className="equipment-metrics"><div><span>Load</span><strong>{formatNumber(equipment.load)}%</strong></div><div><span>Health</span><strong>{formatNumber(equipment.health)}%</strong></div><div><span>Downtime</span><strong>{formatNumber(equipment.downtimeMin)} min</strong></div></div>
          <div className="health-bar"><span style={{ width: `${equipment.health}%` }}/></div>
          <div className="equipment-foot"><div><span>Bottleneck loss</span><strong>{formatNumber(equipment.bottleneckLoss, 2)} ton/jam eq.</strong></div><small>{equipment.action}</small></div>
        </article>)}
      </div>
    </Panel>
  );
}
