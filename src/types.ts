export type Severity = 'normal' | 'watch' | 'warning' | 'critical' | 'info' | 'unavailable';
export type DataStatus = 'actual' | 'simulation' | 'unavailable' | 'stale';
export type VerificationStatus = 'Draft' | 'Submitted' | 'Verified' | 'Approved' | 'Locked' | 'Unverified';
export type ScenarioId = 'normal' | 'supply-delay' | 'plant-derating' | 'high-demand';
export type PeriodId = 'live' | 'today' | 'mtd' | 'ytd';

export interface NavigationItem {
  id: string;
  label: string;
  shortLabel: string;
  icon: IconName;
}

export type IconName =
  | 'overview' | 'location' | 'leaf' | 'factory' | 'quality' | 'equipment'
  | 'energy' | 'inventory' | 'power' | 'balance' | 'maintenance' | 'finance'
  | 'report' | 'database' | 'settings' | 'alert' | 'clock' | 'arrow' | 'check'
  | 'lock' | 'menu' | 'close' | 'play' | 'pause' | 'download' | 'refresh'
  | 'chevron' | 'filter' | 'search' | 'bell' | 'truck' | 'calendar' | 'edit';

export interface Metric {
  id: string;
  label: string;
  value: string;
  rawValue?: number;
  unit?: string;
  caption: string;
  dataStatus: DataStatus;
  verification: VerificationStatus;
  severity?: Severity;
  icon: IconName;
  delta?: number;
  deltaLabel?: string;
  sparkline?: number[];
}

export interface CoverageThreshold {
  code: 'critical' | 'warning' | 'watch' | 'secure';
  label: string;
  minDays: number;
  maxDays: number | null;
  severity: Severity;
  action: string;
}

export interface SourceRequirement {
  id: string;
  name: string;
  module: string;
  status: 'Connected' | 'Pending' | 'Unavailable';
  owner: string;
  criticality: 'Critical' | 'High' | 'Medium';
}

export interface DecisionItem {
  id: string;
  severity: Severity;
  issue: string;
  impact: string;
  recommendedAction: string;
  deadline: string;
  approval: string;
  owner: string;
  valueAtRisk?: string;
  state?: 'Open' | 'Acknowledged' | 'In Progress' | 'Resolved';
}

export interface ModuleDefinition {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  dataRequirements: string[];
  keyVisuals: string[];
  keyDecisions: string[];
}

export interface LivePoint {
  time: string;
  epoch: number;
  coverage: number;
  productionToday: number;
  pelletRate: number;
  grossPower: number;
  netPower: number;
  feedstockRate: number;
  rawMoisture: number;
  moisture: number;
  qualityPass: number;
  auxiliaryPower: number;
  plantLoad: number;
  availability: number;
}

export interface SupplierRecord {
  id: string;
  name: string;
  planned: number;
  delivered: number;
  eta: string;
  etaHours: number;
  routeStage: 'Queued' | 'In Transit' | 'Approaching Gate' | 'Delayed';
  otif: number;
  moisture: number;
  quality: 'Accepted' | 'Hold' | 'Rejected';
  status: Severity;
}

export interface EquipmentRecord {
  id: string;
  name: string;
  area: string;
  load: number;
  health: number;
  status: 'Running' | 'Warning' | 'Trip' | 'Standby';
  downtimeMin: number;
  bottleneckLoss: number;
  action: string;
}

export interface LiveSnapshot {
  timestamp: Date;
  sequence: number;
  scenario: ScenarioId;
  stock: {
    accepted: number;
    reserved: number;
    committed: number;
    usable: number;
    hold: number;
    rework: number;
    rejected: number;
    incoming: number;
    pellet: number;
  };
  consumption: {
    planned: number;
    actualRunRate: number;
    p90: number;
    stress: number;
  };
  coverage: {
    planned: number;
    actual: number;
    stress: number;
    official: number;
    projectedStockoutDays: number;
    deficit30: number;
    deficit90: number;
  };
  operation: {
    pelletRate: number;
    pelletTargetRate: number;
    productionToday: number;
    targetToday: number;
    productionMtd: number;
    targetMtd: number;
    productionYtd: number;
    targetYtd: number;
    yield: number;
    qualityPass: number;
    moisture: number;
    rawMoisture: number;
    totalFeedstockRate: number;
    pelletFeedstockRate: number;
    pltbmFuelRate: number;
    thermalLoad: number;
    grossPower: number;
    auxiliaryPower: number;
    auxiliaryRatio: number;
    plantLoad: number;
    commonLoad: number;
    exportablePower: number;
    reserveMargin: number;
    availability: number;
    downtimeMin: number;
    lostPellet: number;
    lostEnergy: number;
    dataLatencySec: number;
  };
  finance: {
    revenue: number;
    opex: number;
    budgetOpex: number;
    costPerTon: number;
    costPerKwh: number;
    operatingCashFlow: number;
    dscr: number;
  };
  history: LivePoint[];
  suppliers: SupplierRecord[];
  equipment: EquipmentRecord[];
}
