import { useMemo, useState } from 'react';
import { CoveragePanel } from './components/CoveragePanel';
import { DecisionQueue } from './components/DecisionQueue';
import { EnergyPanel } from './components/EnergyPanel';
import { EquipmentPanel } from './components/EquipmentPanel';
import { FinancialPanel } from './components/FinancialPanel';
import { Icon } from './components/Icon';
import { LiveProcessStrip } from './components/LiveProcessStrip';
import { LiveToolbar } from './components/LiveToolbar';
import { MetricCard } from './components/MetricCard';
import { MetricDrawer } from './components/MetricDrawer';
import { ModulePage } from './components/ModulePage';
import { OperationalPanel } from './components/OperationalPanel';
import { Sidebar } from './components/Sidebar';
import { SourceCoverage } from './components/SourceCoverage';
import { StatusPill } from './components/StatusPill';
import { SupplierPanel } from './components/SupplierPanel';
import { ThresholdModal } from './components/ThresholdModal';
import { Toast } from './components/Toast';
import { useLiveSimulation } from './hooks/useLiveSimulation';
import { daysToDate, formatNumber } from './lib/format';
import type { CoverageThreshold, LivePoint, Metric, PeriodId } from './types';
import { coverageThresholds as defaultThresholds, decisionQueue, moduleDefinitions, navigation, sources } from './data/dashboard';

const percentChange = (current: number, previous: number) => previous === 0 ? 0 : (current / previous - 1) * 100;

function historicalPoint(history: LivePoint[], offset = 6) {
  return history[Math.max(0, history.length - 1 - offset)] ?? history[0];
}

function buildMetrics(snapshot: ReturnType<typeof useLiveSimulation>['snapshot'], period: PeriodId): Metric[] {
  const history = snapshot.history;
  const reference = historicalPoint(history, 6);
  const selectedProduction = period === 'today' || period === 'live'
    ? snapshot.operation.productionToday
    : period === 'mtd'
      ? snapshot.operation.productionMtd
      : snapshot.operation.productionYtd;
  const selectedTarget = period === 'today' || period === 'live'
    ? snapshot.operation.targetToday
    : period === 'mtd'
      ? snapshot.operation.targetMtd
      : snapshot.operation.targetYtd;
  const achievement = selectedTarget ? selectedProduction / selectedTarget * 100 : 0;
  const grossNominalSetpoint = 6.30;

  return [
    {
      id: 'coverage',
      label: 'Official Risk Coverage',
      value: formatNumber(snapshot.coverage.official, 2),
      rawValue: snapshot.coverage.official,
      unit: 'hari',
      caption: `Stock-out setelah incoming ± ${snapshot.coverage.projectedStockoutDays} hari`,
      dataStatus: 'simulation', verification: 'Unverified',
      severity: snapshot.coverage.official < 7 ? 'critical' : snapshot.coverage.official < 30 ? 'warning' : snapshot.coverage.official < 90 ? 'watch' : 'normal',
      icon: 'inventory',
      delta: percentChange(snapshot.coverage.official, reference.coverage),
      deltaLabel: 'vs 30 menit',
      sparkline: history.map((point) => point.coverage),
    },
    {
      id: 'production',
      label: `Wood Pellet Production · ${period.toUpperCase()}`,
      value: formatNumber(selectedProduction, period === 'live' || period === 'today' ? 1 : 0),
      rawValue: selectedProduction,
      unit: 'ton',
      caption: `Target ${formatNumber(selectedTarget, 0)} ton`,
      dataStatus: 'simulation', verification: 'Unverified',
      severity: achievement < 90 ? 'critical' : achievement < 95 ? 'warning' : 'normal',
      icon: 'factory',
      delta: achievement - 100,
      deltaLabel: 'vs target',
      sparkline: history.map((point) => point.productionToday),
    },
    {
      id: 'pellet-rate',
      label: 'Pellet Output Rate',
      value: formatNumber(snapshot.operation.pelletRate, 2),
      rawValue: snapshot.operation.pelletRate,
      unit: 'ton/jam',
      caption: `Target ${formatNumber(snapshot.operation.pelletTargetRate, 1)} ton/jam · Yield ${formatNumber(snapshot.operation.yield, 1)}%`,
      dataStatus: 'simulation', verification: 'Unverified',
      severity: snapshot.operation.pelletRate < snapshot.operation.pelletTargetRate * 0.9 ? 'critical' : snapshot.operation.pelletRate < snapshot.operation.pelletTargetRate * 0.95 ? 'warning' : 'normal',
      icon: 'factory',
      delta: (snapshot.operation.pelletRate / snapshot.operation.pelletTargetRate - 1) * 100,
      deltaLabel: 'vs target',
      sparkline: history.map((point) => point.pelletRate),
    },
    {
      id: 'gross-power',
      label: 'PLTBM Gross Power',
      value: formatNumber(snapshot.operation.grossPower, 3),
      rawValue: snapshot.operation.grossPower,
      unit: 'MWe',
      caption: `Aux ${formatNumber(snapshot.operation.auxiliaryPower, 2)} MWe · availability ${formatNumber(snapshot.operation.availability, 2)}%`,
      dataStatus: 'simulation', verification: 'Unverified',
      severity: snapshot.operation.grossPower < 5.8 ? 'critical' : snapshot.operation.grossPower < 6.1 ? 'warning' : 'normal',
      icon: 'power',
      delta: (snapshot.operation.grossPower / grossNominalSetpoint - 1) * 100,
      deltaLabel: 'vs nominal dispatch',
      sparkline: history.map((point) => point.grossPower),
    },
    {
      id: 'surplus',
      label: 'Exportable Surplus',
      value: formatNumber(snapshot.operation.exportablePower, 3),
      rawValue: snapshot.operation.exportablePower,
      unit: 'MWe',
      caption: `Gross ${formatNumber(snapshot.operation.grossPower, 2)} - aux ${formatNumber(snapshot.operation.auxiliaryPower, 2)} - internal ${formatNumber(snapshot.operation.plantLoad, 2)}`,
      dataStatus: 'simulation', verification: 'Unverified',
      severity: snapshot.operation.exportablePower < 0 ? 'critical' : snapshot.operation.exportablePower < 0.2 ? 'warning' : 'normal',
      icon: 'energy',
      delta: percentChange(snapshot.operation.exportablePower, reference.netPower),
      deltaLabel: 'vs 30 menit',
      sparkline: history.map((point) => point.netPower),
    },
    {
      id: 'quality',
      label: 'Pellet Quality Pass',
      value: formatNumber(snapshot.operation.qualityPass, 2),
      rawValue: snapshot.operation.qualityPass,
      unit: '%',
      caption: `Product MC ${formatNumber(snapshot.operation.moisture, 2)}% · raw MC ${formatNumber(snapshot.operation.rawMoisture, 1)}% wb`,
      dataStatus: 'simulation', verification: 'Unverified',
      severity: snapshot.operation.qualityPass < 93 ? 'critical' : snapshot.operation.qualityPass < 95 ? 'warning' : 'normal',
      icon: 'quality',
      delta: snapshot.operation.qualityPass - 95,
      deltaLabel: 'vs minimum',
      sparkline: history.map((point) => point.qualityPass),
    },
  ];
}

function downloadCsv(snapshot: ReturnType<typeof useLiveSimulation>['snapshot']) {
  const rows = [
    ['timestamp','coverage_days','production_today_ton','pellet_rate_tph','gross_power_mwe','auxiliary_power_mwe','plant_load_mwe','exportable_power_mwe','total_feedstock_tph','raw_moisture_pct','product_moisture_pct','quality_pass_pct','availability_pct'],
    ...snapshot.history.map((point) => [
      new Date(point.epoch).toISOString(), point.coverage, point.productionToday, point.pelletRate,
      point.grossPower, point.auxiliaryPower, point.plantLoad, point.netPower, point.feedstockRate,
      point.rawMoisture, point.moisture, point.qualityPass, point.availability,
    ]),
  ];
  const blob = new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'berau-dashboard-live-simulation.csv';
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [period, setPeriod] = useState<PeriodId>('live');
  const [thresholds, setThresholds] = useState<CoverageThreshold[]>(defaultThresholds);
  const [thresholdOpen, setThresholdOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<Metric | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const simulation = useLiveSimulation();
  const activeNavigation = navigation.find((item) => item.id === activePage) ?? navigation[0];
  const activeModule = useMemo(() => moduleDefinitions.find((module) => module.id === activePage), [activePage]);
  const metrics = useMemo(() => buildMetrics(simulation.snapshot, period), [simulation.snapshot, period]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(null), 2600); };
  const supplySeverity = simulation.snapshot.coverage.official < 7 ? 'critical' : simulation.snapshot.coverage.official < 30 ? 'warning' : 'normal';

  return <div className="app-shell">
    <Sidebar navigation={navigation} active={activePage} open={sidebarOpen} onSelect={setActivePage} onClose={() => setSidebarOpen(false)}/>
    <main className="main-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button className="menu-button" onClick={() => setSidebarOpen(true)} aria-label="Buka menu"><Icon name="menu"/></button>
          <div><span className="breadcrumb">BERAU / {activeNavigation.shortLabel.toUpperCase()}</span><strong>Integrated Wood Pellet Plant & Biomass Power Plant Dashboard</strong></div>
        </div>
        <div className="topbar-right">
          <div className="topbar-meta desktop-only"><span>Site</span><strong>Berau</strong></div>
          <div className="topbar-meta desktop-only"><span>Mode</span><strong>Live Simulation</strong></div>
          <button className="notification-button" onClick={() => notify('Executive action center masih memiliki item terbuka')}><Icon name="bell" size={18}/><i/></button>
          <StatusPill severity="warning">SIMULATION · UNVERIFIED</StatusPill>
          <button className="profile-button">BD</button>
        </div>
      </header>
      <div className="content-shell">
        {activePage === 'overview' ? <div className="overview-page">
          <section className="executive-question">
            <div>
              <span className="page-eyebrow">BOARD DECISION FRAME</span>
              <h1>Apakah pasokan aman, fasilitas bekerja sesuai target, dan operasi masih menghasilkan margin yang layak?</h1>
              <p>Keamanan pasokan · keandalan operasi · kelayakan ekonomi · keputusan berbasis exception.</p>
            </div>
            <div className="question-status">
              <StatusPill severity={supplySeverity}>{simulation.snapshot.coverage.official < 7 ? 'CRITICAL SUPPLY RISK' : simulation.snapshot.coverage.official < 30 ? 'SUPPLY WATCH' : 'OPERATING WITHIN PLAN'}</StatusPill>
              <small>Coverage {formatNumber(simulation.snapshot.coverage.official, 2)} hari · proyeksi stock-out {daysToDate(simulation.snapshot.coverage.projectedStockoutDays, simulation.snapshot.timestamp)}</small>
            </div>
          </section>
          <LiveToolbar timestamp={simulation.snapshot.timestamp} running={simulation.running} speed={simulation.speed} scenario={simulation.scenario} period={period} onRunning={simulation.setRunning} onSpeed={simulation.setSpeed} onScenario={simulation.setScenario} onPeriod={setPeriod} onRefresh={simulation.refresh} onExport={() => { downloadCsv(simulation.snapshot); notify('CSV simulasi real-time berhasil dibuat'); }}/>
          <section className="metric-grid">{metrics.map((metric) => <MetricCard key={`${metric.id}-${simulation.snapshot.sequence}`} metric={metric} onClick={setSelectedMetric}/>)}</section>
          <LiveProcessStrip snapshot={simulation.snapshot}/>
          <div className="dashboard-grid dashboard-grid-top"><CoveragePanel thresholds={thresholds} snapshot={simulation.snapshot} onConfigure={() => setThresholdOpen(true)}/><OperationalPanel snapshot={simulation.snapshot}/></div>
          <div className="dashboard-grid"><EnergyPanel snapshot={simulation.snapshot}/><FinancialPanel snapshot={simulation.snapshot}/></div>
          <SupplierPanel snapshot={simulation.snapshot}/>
          <EquipmentPanel snapshot={simulation.snapshot}/>
          <DecisionQueue items={decisionQueue} onNotify={notify}/>
          <SourceCoverage sources={sources}/>
        </div> : activeModule ? <ModulePage module={activeModule} snapshot={simulation.snapshot}/> : null}
      </div>
      <nav className="mobile-nav">{navigation.slice(0,4).map((item) => <button key={item.id} className={activePage === item.id ? 'active' : ''} onClick={() => setActivePage(item.id)}><Icon name={item.icon} size={19}/><span>{item.shortLabel}</span></button>)}<button onClick={() => setSidebarOpen(true)}><Icon name="menu" size={19}/><span>Lainnya</span></button></nav>
    </main>
    <ThresholdModal open={thresholdOpen} thresholds={thresholds} onClose={() => setThresholdOpen(false)} onSave={(next) => { setThresholds(next); notify('Threshold demo diperbarui'); }}/>
    <MetricDrawer metric={selectedMetric} onClose={() => setSelectedMetric(null)}/>
    <Toast message={toast}/>
  </div>;
}
