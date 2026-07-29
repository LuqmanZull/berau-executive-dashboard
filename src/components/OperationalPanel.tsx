import type { LiveSnapshot, Severity } from '../types';
import { formatNumber } from '../lib/format';
import { LiveChart } from './LiveChart';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface Props { snapshot: LiveSnapshot; }

export function OperationalPanel({ snapshot }: Props) {
  const achievement = snapshot.operation.targetToday > 0 ? snapshot.operation.productionToday / snapshot.operation.targetToday * 100 : 0;
  const pltbmStatus: Severity = snapshot.operation.grossPower >= 6.15 && snapshot.operation.availability >= 91 ? 'normal' : snapshot.operation.grossPower >= 5.8 ? 'warning' : 'critical';
  const plantStatus: Severity = snapshot.operation.pelletRate >= snapshot.operation.pelletTargetRate * 0.97 ? 'normal' : snapshot.operation.pelletRate >= snapshot.operation.pelletTargetRate * 0.93 ? 'warning' : 'critical';
  const items = [
    { label: 'Pabrik Wood Pellet', value: `${formatNumber(snapshot.operation.pelletRate, 1)} ton/jam`, sub: `Yield ${formatNumber(snapshot.operation.yield, 1)}%`, status: plantStatus, badge: plantStatus === 'normal' ? 'RUNNING STABLE' : 'MONITOR' },
    { label: 'PLTBM', value: `${formatNumber(snapshot.operation.grossPower, 2)} MWe gross`, sub: `Aux ${formatNumber(snapshot.operation.auxiliaryPower, 2)} MWe · Avail ${formatNumber(snapshot.operation.availability, 1)}%`, status: pltbmStatus, badge: pltbmStatus === 'normal' ? 'ONLINE STABLE' : 'DERATED' },
    { label: 'Production vs Target', value: `${formatNumber(achievement, 1)}% hari ini`, sub: `${formatNumber(snapshot.operation.productionToday, 0)} / ${formatNumber(snapshot.operation.targetToday, 0)} ton`, status: achievement >= 98 ? 'normal' : achievement >= 95 ? 'warning' : 'critical', badge: achievement >= 98 ? 'ON TRACK' : 'CATCH UP' },
    { label: 'Pellet Quality Pass', value: `${formatNumber(snapshot.operation.qualityPass, 1)}%`, sub: `Product moisture ${formatNumber(snapshot.operation.moisture, 2)}%`, status: snapshot.operation.qualityPass >= 95 ? 'normal' : 'warning', badge: snapshot.operation.qualityPass >= 95 ? 'PASS' : 'WATCH' },
    { label: 'Critical Downtime', value: `${formatNumber(snapshot.operation.downtimeMin)} menit`, sub: `Lost energy ${formatNumber(snapshot.operation.lostEnergy, 1)} MWh`, status: snapshot.operation.downtimeMin > 90 ? 'critical' : snapshot.operation.downtimeMin > 30 ? 'warning' : 'normal', badge: snapshot.operation.downtimeMin > 90 ? 'HIGH' : 'MONITOR' },
  ] as const;

  return (
    <Panel title="Operational Reliability" eyebrow="Current operating health" action={<StatusPill severity={items.some((i) => i.status === 'critical') ? 'critical' : items.some((i) => i.status === 'warning') ? 'warning' : 'normal'}>LIVE</StatusPill>}>
      <div className="operational-list">
        {items.map((item) => <div className="operational-row" key={item.label}><div><strong>{item.label}</strong><span>{item.value}</span><small>{item.sub}</small></div><StatusPill severity={item.status}>{item.badge}</StatusPill></div>)}
      </div>
      <div className="operational-kpi-strip">
        <div className="mini-kpi"><span>Net power to internal + export</span><strong>{formatNumber(snapshot.operation.grossPower - snapshot.operation.auxiliaryPower, 2)} MWe</strong><small>setelah auxiliary PLTBM</small></div>
        <div className="mini-kpi"><span>Exportable after plant load</span><strong>{formatNumber(snapshot.operation.exportablePower, 2)} MWe</strong><small>gross - aux - internal - common</small></div>
        <div className="mini-kpi"><span>Dryer thermal load</span><strong>{formatNumber(snapshot.operation.thermalLoad, 2)} MWth</strong><small>driver utama bottleneck proses</small></div>
      </div>
      <div className="mini-live-section">
        <div className="mini-live-head"><div><strong>Pellet vs PLTBM synchronized stream</strong><span>Output pellet dan gross power bergerak dalam satu engine proses</span></div><b>{formatNumber(snapshot.operation.pelletRate, 1)} ton/jam · {formatNumber(snapshot.operation.grossPower, 2)} MWe</b></div>
        <LiveChart data={snapshot.history} series={[{ key: 'pelletRate', label: 'Pellet rate', unit: 'ton/jam', tone: 'teal' }, { key: 'grossPower', label: 'Gross power', unit: 'MWe', tone: 'blue' }]} height={155} compact />
      </div>
      <div className="lost-output-card"><div><span>Operational implication today</span><strong>{formatNumber(snapshot.operation.lostPellet)} ton pellet · {formatNumber(snapshot.operation.lostEnergy, 1)} MWh</strong></div><p>Akumulasi deviasi target, derating, dan event downtime pada stream berjalan. Status normal berarti plant tetap beroperasi wajar walau tidak selalu tepat 100% dari kapasitas desain.</p></div>
    </Panel>
  );
}
