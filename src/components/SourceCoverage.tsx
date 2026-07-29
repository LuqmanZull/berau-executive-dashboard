import type { SourceRequirement } from '../types';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface SourceCoverageProps {
  sources: SourceRequirement[];
}

export function SourceCoverage({ sources }: SourceCoverageProps) {
  const connected = sources.filter((source) => source.status === 'Connected').length;
  const percentage = Math.round((connected / sources.length) * 100);

  return (
    <Panel title="Data Readiness" eyebrow="Source coverage and governance">
      <div className="readiness-head">
        <div>
          <strong>{percentage}%</strong>
          <span>Operational sources connected</span>
        </div>
        <div className="readiness-bar"><span style={{ width: `${percentage}%` }} /></div>
      </div>
      <div className="source-list">
        {sources.map((source) => (
          <div className="source-row" key={source.id}>
            <div>
              <strong>{source.name}</strong>
              <span>{source.module} · Owner: {source.owner}</span>
            </div>
            <div className="source-status">
              <span className={`criticality criticality-${source.criticality.toLowerCase()}`}>{source.criticality}</span>
              <StatusPill severity={source.status === 'Connected' ? 'normal' : source.status === 'Pending' ? 'warning' : 'unavailable'} compact>{source.status}</StatusPill>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
