import { useMemo, useState } from 'react';
import type { LivePoint } from '../types';
import { formatNumber } from '../lib/format';

type ChartDataKey =
  | 'pelletRate'
  | 'grossPower'
  | 'netPower'
  | 'feedstockRate'
  | 'moisture'
  | 'plantLoad';

interface Series {
  key: ChartDataKey;
  label: string;
  unit: string;
  tone: 'teal' | 'blue' | 'amber';
}

interface LiveChartProps {
  data: LivePoint[];
  series: Series[];
  height?: number;
  compact?: boolean;
}

const toneClass = {
  teal: 'chart-teal',
  blue: 'chart-blue',
  amber: 'chart-amber',
};

export function LiveChart({
  data,
  series,
  height = 220,
  compact = false,
}: LiveChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 720;

  const padding = {
    top: 22,
    right: 26,
    bottom: compact ? 22 : 38,
    left: 40,
  };

  const values = useMemo(
    () =>
      series.flatMap((item) =>
        data.map((point) => Number(point[item.key])),
      ),
    [data, series],
  );

  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = Math.max(max - min, 1);

  const low = min - spread * 0.18;
  const high = max + spread * 0.18;

  const x = (index: number) =>
    padding.left +
    (index / Math.max(data.length - 1, 1)) *
      (width - padding.left - padding.right);

  const y = (value: number) =>
    padding.top +
    ((high - value) / (high - low)) *
      (height - padding.top - padding.bottom);

  const active =
    hoverIndex === null ? null : data[hoverIndex];

  return (
    <div className={`live-chart-wrap ${compact ? 'compact' : ''}`}>
      <div className="chart-legend">
        {series.map((item) => (
          <span key={item.key}>
            <i className={toneClass[item.tone]} />
            {item.label}
          </span>
        ))}
      </div>

      <svg
        className="live-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Grafik data simulasi real-time"
      >
        {[0, 1, 2, 3].map((row) => {
          const yy =
            padding.top +
            row *
              ((height - padding.top - padding.bottom) / 3);

          return (
            <line
              key={row}
              x1={padding.left}
              y1={yy}
              x2={width - padding.right}
              y2={yy}
              className="chart-grid"
            />
          );
        })}

        {series.map((item) => {
          const points = data
            .map(
              (point, index) =>
                `${x(index)},${y(Number(point[item.key]))}`,
            )
            .join(' ');

          return (
            <polyline
              key={item.key}
              points={points}
              className={`chart-line ${toneClass[item.tone]}`}
            />
          );
        })}

        {data.map((point, index) => (
          <rect
            key={point.epoch}
            x={
              x(index) -
              Math.max(
                5,
                (width - padding.left - padding.right) /
                  data.length /
                  2,
              )
            }
            y={padding.top}
            width={Math.max(
              10,
              (width - padding.left - padding.right) /
                data.length,
            )}
            height={
              height - padding.top - padding.bottom
            }
            fill="transparent"
            onMouseEnter={() => setHoverIndex(index)}
            onMouseLeave={() => setHoverIndex(null)}
          />
        ))}

        {hoverIndex !== null ? (
          <line
            x1={x(hoverIndex)}
            y1={padding.top}
            x2={x(hoverIndex)}
            y2={height - padding.bottom}
            className="chart-hover-line"
          />
        ) : null}

        {!compact &&
          data
            .filter(
              (_, index) =>
                index % 7 === 0 ||
                index === data.length - 1,
            )
            .map((point) => {
              const index = data.indexOf(point);

              return (
                <text
                  key={point.epoch}
                  x={x(index)}
                  y={height - 10}
                  className="chart-axis-label"
                  textAnchor="middle"
                >
                  {point.time}
                </text>
              );
            })}
      </svg>

      {active ? (
        <div className="chart-tooltip">
          <strong>{active.time}</strong>

          {series.map((item) => (
            <span key={item.key}>
              {item.label}:{' '}
              <b>
                {formatNumber(
                  Number(active[item.key]),
                  2,
                )}{' '}
                {item.unit}
              </b>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}