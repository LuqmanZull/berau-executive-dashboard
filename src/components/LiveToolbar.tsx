import type { PeriodId, ScenarioId } from '../types';
import { formatDateTime } from '../lib/format';
import { Icon } from './Icon';

interface Props {
  timestamp: Date;
  running: boolean;
  speed: number;
  scenario: ScenarioId;
  period: PeriodId;
  onRunning: (value: boolean) => void;
  onSpeed: (value: number) => void;
  onScenario: (value: ScenarioId) => void;
  onPeriod: (value: PeriodId) => void;
  onRefresh: () => void;
  onExport: () => void;
}

export function LiveToolbar(props: Props) {
  return (
    <section className="live-toolbar">
      <div className="live-state">
        <span className={`live-dot ${props.running ? 'pulse' : ''}`} />
        <div>
          <strong>{props.running ? 'SIMULASI REAL-TIME AKTIF' : 'SIMULASI DIJEDA'}</strong>
          <small>{formatDateTime(props.timestamp)} · stream tersinkron · 5 menit simulasi/tick</small>
        </div>
      </div>
      <div className="toolbar-controls">
        <select value={props.scenario} onChange={(event: { target: { value: string } }) => props.onScenario(event.target.value as ScenarioId)} aria-label="Pilih skenario">
          <option value="normal">Skenario: Normal Operation</option>
          <option value="supply-delay">Skenario: Supply Delay</option>
          <option value="plant-derating">Skenario: PLTBM Derating</option>
          <option value="high-demand">Skenario: High Demand</option>
        </select>
        <div className="segmented">
          {(['live','today','mtd','ytd'] as PeriodId[]).map((item) => <button key={item} className={props.period === item ? 'active' : ''} onClick={() => props.onPeriod(item)}>{item.toUpperCase()}</button>)}
        </div>
        <button className="tool-button" onClick={() => props.onRunning(!props.running)}><Icon name={props.running ? 'pause' : 'play'} size={16}/>{props.running ? 'Jeda' : 'Jalankan'}</button>
        <select className="speed-select" value={props.speed} onChange={(event: { target: { value: string } }) => props.onSpeed(Number(event.target.value))} aria-label="Kecepatan simulasi"><option value={1}>1×</option><option value={5}>5×</option><option value={20}>20×</option></select>
        <button className="icon-button" onClick={props.onRefresh} aria-label="Refresh"><Icon name="refresh" size={17}/></button>
        <button className="tool-button" onClick={props.onExport}><Icon name="download" size={16}/>CSV</button>
      </div>
    </section>
  );
}
