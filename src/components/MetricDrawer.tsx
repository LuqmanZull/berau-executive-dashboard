import type { Metric } from '../types';
import { Icon } from './Icon';
import { Sparkline } from './Sparkline';
import { StatusPill } from './StatusPill';

interface Props { metric: Metric | null; onClose: () => void; }
export function MetricDrawer({ metric, onClose }: Props) {
  return <><button className={`drawer-backdrop ${metric ? 'visible' : ''}`} onClick={onClose} aria-label="Tutup detail"/><aside className={`metric-drawer ${metric ? 'open' : ''}`}>{metric ? <><header><div><span className="panel-eyebrow">KPI detail</span><h2>{metric.label}</h2></div><button className="icon-button" onClick={onClose}><Icon name="close"/></button></header><div className="drawer-value"><strong>{metric.value}</strong><span>{metric.unit}</span></div><StatusPill severity={metric.severity ?? 'info'}>SIMULATED LIVE DATA</StatusPill>{metric.sparkline ? <div className="drawer-spark"><Sparkline values={metric.sparkline}/></div> : null}<div className="drawer-section"><h3>Interpretasi</h3><p>{metric.caption}. Nilai berubah mengikuti skenario dan engine simulasi, bukan berasal dari alat lapangan.</p></div><div className="drawer-section"><h3>Metadata</h3><dl><div><dt>Status data</dt><dd>Simulation</dd></div><div><dt>Verification</dt><dd>{metric.verification}</dd></div><div><dt>Refresh</dt><dd>±2 detik pada 1×</dd></div><div><dt>Action</dt><dd>Gunakan hanya untuk preview desain</dd></div></dl></div></> : null}</aside></>;
}
