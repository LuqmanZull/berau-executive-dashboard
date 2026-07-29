import type { LiveSnapshot, Severity } from '../types';
import { formatNumber } from '../lib/format';
import { LiveChart } from './LiveChart';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface Props { snapshot: LiveSnapshot; }

function barSeverity(value: number): Severity {
  if (value < 0) return 'critical';
  if (value < 0.2) return 'warning';
  return 'normal';
}

export function EnergyPanel({ snapshot }: Props) {
  const balance = [
    { label: 'Gross', value: snapshot.operation.grossPower, unit: 'MWe', severity: 'normal' as Severity },
    { label: 'Auxiliary', value: snapshot.operation.auxiliaryPower, unit: 'MWe', severity: 'info' as Severity },
    { label: 'Plant Load', value: snapshot.operation.plantLoad, unit: 'MWe', severity: 'info' as Severity },
    { label: 'Common', value: snapshot.operation.commonLoad, unit: 'MWe', severity: 'info' as Severity },
    { label: 'Exportable', value: snapshot.operation.exportablePower, unit: 'MWe', severity: barSeverity(snapshot.operation.exportablePower) },
  ];
  const netAfterAux = snapshot.operation.grossPower - snapshot.operation.auxiliaryPower;
  const internalShare = snapshot.operation.grossPower > 0 ? (snapshot.operation.plantLoad + snapshot.operation.commonLoad) / snapshot.operation.grossPower * 100 : 0;
  const exportShare = snapshot.operation.grossPower > 0 ? snapshot.operation.exportablePower / snapshot.operation.grossPower * 100 : 0;
  const selfSufficiency = snapshot.operation.plantLoad + snapshot.operation.commonLoad <= netAfterAux;

  return (
    <Panel title="Power & Energy Allocation" eyebrow="Dual-purpose PLTBM" action={<StatusPill severity={barSeverity(snapshot.operation.exportablePower)}>{snapshot.operation.exportablePower > 0 ? 'SURPLUS' : 'TIGHT'}</StatusPill>}>
      <div className="energy-bridge-card">
        {balance.map((item, index) => <div key={item.label} className="energy-bridge-node"><small>{item.label}</small><strong>{formatNumber(item.value, item.label === 'Gross' ? 2 : 2)} {item.unit}</strong>{index < balance.length - 1 ? <span className="energy-bridge-operator">{item.label === 'Gross' ? '−' : item.label === 'Common' ? '=' : '−'}</span> : null}</div>)}
      </div>
      <div className="energy-breakdown-grid">
        <div className="energy-row-card"><span>Gross PLTBM generation</span><strong>{formatNumber(snapshot.operation.grossPower, 2)} MWe</strong><small>operating setpoint pada kondisi normal</small></div>
        <div className="energy-row-card"><span>PLTBM auxiliary</span><strong>{formatNumber(snapshot.operation.auxiliaryPower, 2)} MWe</strong><small>{formatNumber(snapshot.operation.auxiliaryRatio, 1)}% dari gross</small></div>
        <div className="energy-row-card"><span>Pellet plant internal load</span><strong>{formatNumber(snapshot.operation.plantLoad, 2)} MWe</strong><small>{formatNumber(snapshot.operation.pelletRate, 1)} ton/jam @ 140 kWh/ton</small></div>
        <div className="energy-row-card"><span>Common facility load</span><strong>{formatNumber(snapshot.operation.commonLoad, 2)} MWe</strong><small>utility umum dan balance of plant</small></div>
        <div className="energy-row-card"><span>Net after auxiliary</span><strong>{formatNumber(netAfterAux, 2)} MWe</strong><small>tersedia untuk plant + common + export</small></div>
        <div className="energy-row-card"><span>Exportable surplus</span><strong>{formatNumber(snapshot.operation.exportablePower, 2)} MWe</strong><small>{snapshot.operation.exportablePower > 0 ? 'potensi ekspor setelah beban internal' : 'tidak ada ruang ekspor'}</small></div>
      </div>
      <div className="coverage-mini-grid energy-mini-grid">
        <div className="mini-kpi"><span>Internal load share</span><strong>{formatNumber(internalShare, 1)}%</strong><small>dari gross generation</small></div>
        <div className="mini-kpi"><span>Export share</span><strong>{formatNumber(exportShare, 1)}%</strong><small>dari gross generation</small></div>
        <div className="mini-kpi"><span>Self-sufficiency</span><strong>{selfSufficiency ? 'Covered' : 'Tight'}</strong><small>internal load tersuplai oleh PLTBM</small></div>
      </div>
      <div className="energy-chart-box">
        <div className="mini-live-head"><div><strong>Gross, internal load, and exportable power</strong><span>Rekonsiliasi energi pada stream berjalan</span></div><b>{formatNumber(snapshot.operation.exportablePower, 2)} MWe exportable</b></div>
        <LiveChart data={snapshot.history} series={[{ key: 'grossPower', label: 'Gross', unit: 'MWe', tone: 'blue' }, { key: 'plantLoad', label: 'Plant Load', unit: 'MWe', tone: 'amber' }, { key: 'netPower', label: 'Exportable', unit: 'MWe', tone: 'teal' }]} height={190}/>
      </div>
      <div className="scenario-box"><div><span className="scenario-label">ACTIVE FUEL SCENARIO</span><strong>Wood Waste Direct → PLTBM</strong><small>Wood Pellet diprioritaskan untuk penjualan eksternal. Skenario fuel pellet tetap nonaktif.</small></div><StatusPill severity="normal">ACTIVE</StatusPill></div>
    </Panel>
  );
}
