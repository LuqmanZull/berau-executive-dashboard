interface SparklineProps { values: number[]; tone?: 'teal' | 'amber' | 'red'; }
export function Sparkline({ values, tone = 'teal' }: SparklineProps) {
  const w = 120; const h = 34; const min = Math.min(...values); const max = Math.max(...values); const spread = Math.max(max - min, 1);
  const points = values.map((value, index) => `${(index / Math.max(values.length - 1, 1)) * w},${h - ((value - min) / spread) * (h - 5) - 2}`).join(' ');
  return <svg className={`sparkline sparkline-${tone}`} viewBox={`0 0 ${w} ${h}`} aria-hidden="true"><polyline points={points} /></svg>;
}
