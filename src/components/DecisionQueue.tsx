import { useMemo, useState } from 'react';
import type { DecisionItem } from '../types';
import { Icon } from './Icon';
import { Panel } from './Panel';
import { StatusPill } from './StatusPill';

interface DecisionQueueProps { items: DecisionItem[]; onNotify?: (message: string) => void; }

type DecisionState = NonNullable<DecisionItem['state']>;
const nextState: Record<DecisionState, DecisionState> = { Open: 'Acknowledged', Acknowledged: 'In Progress', 'In Progress': 'Resolved', Resolved: 'Open' };

export function DecisionQueue({ items, onNotify }: DecisionQueueProps) {
  const [states, setStates] = useState<Record<string, DecisionState>>(() => Object.fromEntries(items.map((item) => [item.id, item.state ?? 'Open'])));
  const [filter, setFilter] = useState<'all' | 'open'>('open');
  const visible = useMemo(() => items.filter((item) => filter === 'all' || states[item.id] !== 'Resolved'), [filter, items, states]);
  const openCount = Object.values(states).filter((state) => state !== 'Resolved').length;
  const criticalCount = items.filter((item) => item.severity === 'critical' && states[item.id] !== 'Resolved').length;
  const advance = (item: DecisionItem) => {
    const current = states[item.id]; const next = nextState[current];
    setStates((existing) => ({ ...existing, [item.id]: next }));
    onNotify?.(`${item.issue.slice(0, 42)}… → ${next}`);
  };
  return (
    <Panel title="Executive Action Center" eyebrow="Issues, impact, decision and accountability" action={<div className="decision-actions"><div className="segmented small"><button className={filter === 'open' ? 'active' : ''} onClick={() => setFilter('open')}>Open</button><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Semua</button></div><span className="count-badge">{openCount} OPEN</span></div>}>
      <div className="coverage-mini-grid decision-summary-grid">
        <div className="mini-kpi"><span>Critical items</span><strong>{criticalCount}</strong><small>harus ditutup sebelum keputusan besar</small></div>
        <div className="mini-kpi"><span>Items still open</span><strong>{openCount}</strong><small>membutuhkan owner dan deadline jelas</small></div>
        <div className="mini-kpi"><span>Decision principle</span><strong>Actionable</strong><small>setiap row harus mengarah ke tindakan Board</small></div>
      </div>
      <div className="decision-table" role="table" aria-label="Executive action center">
        <div className="decision-header" role="row"><span>Risk / Issue</span><span>Business Impact</span><span>Recommended Action</span><span>Owner / Gate</span><span>Status</span></div>
        {visible.map((item) => <article className="decision-row" role="row" key={item.id}><div className="decision-issue"><Icon name="alert" size={18}/><div><StatusPill severity={item.severity} compact>{item.severity.toUpperCase()}</StatusPill><strong>{item.issue}</strong><small>{item.valueAtRisk ?? ''}</small></div></div><p>{item.impact}</p><p>{item.recommendedAction}</p><div className="decision-gate"><strong>{item.owner}</strong><span>{item.deadline}</span><small>{item.approval}</small></div><button className={`decision-state state-${states[item.id].toLowerCase().replace(' ', '-')}`} onClick={() => advance(item)}>{states[item.id]}<Icon name="chevron" size={13}/></button></article>)}
      </div>
    </Panel>
  );
}
