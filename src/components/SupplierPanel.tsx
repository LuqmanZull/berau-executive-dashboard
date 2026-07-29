import { useMemo, useState } from 'react';
import type { LiveSnapshot, Severity, SupplierRecord } from '../types';
import { formatNumber } from '../lib/format';
import { Icon } from './Icon';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface Props { snapshot: LiveSnapshot; }

function actionLabel(supplier: SupplierRecord) {
  if (supplier.status === 'critical') return 'Expedite / escalate';
  if (supplier.quality === 'Hold') return 'Review QC release';
  return 'Keep on plan';
}

function stageTone(stage: SupplierRecord['routeStage']): Severity {
  if (stage === 'Delayed') return 'critical';
  if (stage === 'Approaching Gate') return 'normal';
  return 'info';
}

export function SupplierPanel({ snapshot }: Props) {
  const [filter, setFilter] = useState<'all' | 'risk'>('all');
  const visible = useMemo(() => filter === 'all' ? snapshot.suppliers : snapshot.suppliers.filter((supplier) => supplier.status !== 'normal'), [filter, snapshot.suppliers]);
  const summary = useMemo(() => {
    const planned = snapshot.suppliers.reduce((sum, item) => sum + item.planned, 0);
    const delivered = snapshot.suppliers.reduce((sum, item) => sum + item.delivered, 0);
    const atRisk = snapshot.suppliers.filter((item) => item.status !== 'normal').reduce((sum, item) => sum + Math.max(0, item.planned - item.delivered), 0);
    const onHold = snapshot.suppliers.filter((item) => item.quality === 'Hold').length;
    const late = snapshot.suppliers.filter((item) => item.routeStage === 'Delayed').length;
    return { planned, delivered, atRisk, onHold, late };
  }, [snapshot.suppliers]);

  return (
    <Panel title="Supplier & Incoming Risk" eyebrow="Procurement execution" action={<div className="segmented small"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Semua</button><button className={filter === 'risk' ? 'active' : ''} onClick={() => setFilter('risk')}>Berisiko</button></div>}>
      <div className="coverage-mini-grid supplier-summary-grid">
        <div className="mini-kpi"><span>Total plan vs delivered</span><strong>{formatNumber(summary.delivered)} / {formatNumber(summary.planned)} ton</strong><small>{formatNumber(summary.delivered / summary.planned * 100, 1)}% fulfilment</small></div>
        <div className="mini-kpi"><span>At-risk incoming tonnage</span><strong>{formatNumber(summary.atRisk)} ton</strong><small>berasal dari supplier warning + critical</small></div>
        <div className="mini-kpi"><span>Hold / late suppliers</span><strong>{summary.onHold} hold · {summary.late} late</strong><small>prioritas review incoming</small></div>
      </div>
      <div className="supplier-table">
        <div className="supplier-head"><span>Supplier</span><span>Delivery</span><span>OTIF</span><span>Quality & Moisture</span><span>ETA / Route</span><span>Action</span></div>
        {visible.map((supplier) => <div className="supplier-row supplier-row-6" key={supplier.id}>
          <div className="supplier-name"><span className="supplier-icon"><Icon name="truck" size={16}/></span><div><strong>{supplier.name}</strong><small>{supplier.id}</small></div></div>
          <div><strong>{formatNumber(supplier.delivered)} / {formatNumber(supplier.planned)}</strong><small>{formatNumber(supplier.planned - supplier.delivered)} ton remaining</small></div>
          <div><strong>{formatNumber(supplier.otif, 1)}%</strong><span className="micro-progress"><i style={{ width: `${supplier.otif}%` }}/></span></div>
          <div><StatusPill severity={supplier.quality === 'Accepted' ? 'normal' : supplier.quality === 'Hold' ? 'warning' : 'critical'} compact>{supplier.quality}</StatusPill><small>MC {formatNumber(supplier.moisture, 1)}%</small></div>
          <div><strong>{supplier.eta}</strong><small>{supplier.etaHours >= 0 ? `${formatNumber(supplier.etaHours, 1)} jam menuju site` : `${formatNumber(Math.abs(supplier.etaHours), 1)} jam overdue`}</small><StatusPill severity={stageTone(supplier.routeStage)} compact>{supplier.routeStage}</StatusPill></div>
          <div><StatusPill severity={supplier.status} compact>{supplier.status === 'normal' ? 'ON PLAN' : supplier.status === 'critical' ? 'AT RISK' : 'WATCH'}</StatusPill><small>{actionLabel(supplier)}</small></div>
        </div>)}
      </div>
    </Panel>
  );
}
