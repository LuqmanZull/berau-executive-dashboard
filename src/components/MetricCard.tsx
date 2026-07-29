import type { Metric } from '../types';
import { Icon } from './Icon';
import { Sparkline } from './Sparkline';
import { StatusPill } from './StatusPill';

interface MetricCardProps { metric: Metric; onClick?: (metric: Metric) => void; }

export function MetricCard({ metric, onClick }: MetricCardProps) {
  const deltaTone = (metric.delta ?? 0) < -2 ? 'negative' : (metric.delta ?? 0) > 2 ? 'positive' : 'neutral';
  return (
    <button className={`metric-card metric-live-refresh ${metric.severity ? `metric-${metric.severity}` : ''}`} onClick={() => onClick?.(metric)} aria-live="polite">
      <div className="metric-head">
        <span className="metric-icon"><Icon name={metric.icon} size={19} /></span>
        <StatusPill severity={metric.dataStatus === 'unavailable' ? 'unavailable' : metric.severity ?? 'info'} compact>{metric.dataStatus === 'simulation' ? 'LIVE' : metric.dataStatus.toUpperCase()}</StatusPill>
      </div>
      <div className="metric-label">{metric.label}</div>
      <div className="metric-value-row"><strong className="metric-value">{metric.value}</strong>{metric.unit ? <span className="metric-unit">{metric.unit}</span> : null}</div>
      {metric.sparkline ? <Sparkline values={metric.sparkline} tone={metric.severity === 'critical' ? 'red' : metric.severity === 'warning' ? 'amber' : 'teal'} /> : null}
      <div className="metric-footer-row">
        <span className={`metric-delta ${deltaTone}`}>{metric.delta !== undefined ? `${metric.delta > 0 ? '+' : ''}${metric.delta.toFixed(1)}%` : '—'} <small>{metric.deltaLabel ?? 'vs target'}</small></span>
        <span className="metric-open">Detail <Icon name="chevron" size={13} /></span>
      </div>
      <div className="metric-caption">{metric.caption}</div>
    </button>
  );
}
