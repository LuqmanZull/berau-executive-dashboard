import type { LiveSnapshot } from '../types';
import { formatNumber } from '../lib/format';
import { Icon } from './Icon';

interface Props { snapshot: LiveSnapshot; }

export function LiveProcessStrip({ snapshot }: Props) {
  const items = [
    { label: 'Total Feedstock Flow', value: formatNumber(snapshot.operation.totalFeedstockRate, 1), unit: 'ton/jam', icon: 'leaf' as const },
    { label: 'Raw Wood Moisture', value: formatNumber(snapshot.operation.rawMoisture, 1), unit: '% wb', icon: 'inventory' as const },
    { label: 'Dryer Thermal Load', value: formatNumber(snapshot.operation.thermalLoad, 2), unit: 'MWth', icon: 'energy' as const },
    { label: 'PLTBM Auxiliary', value: formatNumber(snapshot.operation.auxiliaryRatio, 1), unit: '% gross', icon: 'power' as const },
    { label: 'Plant Internal Load', value: formatNumber(snapshot.operation.plantLoad, 2), unit: 'MWe', icon: 'factory' as const },
    { label: 'Signal Latency', value: formatNumber(snapshot.operation.dataLatencySec, 1), unit: 'detik', icon: 'clock' as const },
  ];

  return (
    <section className="process-pulse" aria-label="Synchronized process pulse">
      <div className="process-pulse-title">
        <span className="live-dot pulse" />
        <div>
          <strong>LIVE PROCESS PULSE</strong>
          <small>Feedstock → Pellet Plant → PLTBM → Internal Load → Surplus</small>
        </div>
      </div>
      <div className="process-pulse-grid">
        {items.map((item) => (
          <div className="process-pulse-item" key={item.label}>
            <span className="process-pulse-icon"><Icon name={item.icon} size={15} /></span>
            <div><small>{item.label}</small><strong>{item.value} <em>{item.unit}</em></strong></div>
          </div>
        ))}
      </div>
    </section>
  );
}
