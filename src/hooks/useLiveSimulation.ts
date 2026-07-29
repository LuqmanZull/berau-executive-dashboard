import { useEffect, useMemo, useRef, useState } from 'react';
import type { EquipmentRecord, LivePoint, LiveSnapshot, ScenarioId, SupplierRecord } from '../types';

const SIMULATED_MINUTES_PER_TICK = 5;
const HISTORY_POINTS = 48;
const PELLET_DESIGN_RATE_TPH = 37.5;
const PLTBM_GROSS_CAPACITY_MWE = 6.5;
const SPECIFIC_ELECTRICITY_KWH_PER_TON = 140;
const PELLET_RAW_WOOD_RATE_TPH = 75;
const PLTBM_WOOD_WASTE_RATE_TPH = 26.19;
const PLANNED_DAILY_RAW_WOOD = 809_527 / 365;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number, digits = 2) => Number(value.toFixed(digits));
const smooth = (current: number, target: number, response: number) => current + (target - current) * response;
const signal = (sequence: number, phase = 0) => (
  Math.sin(sequence * 0.53 + phase) * 0.52
  + Math.sin(sequence * 0.17 + phase * 1.7) * 0.31
  + Math.sin(sequence * 0.071 + phase * 0.6) * 0.17
);

const suppliersBase: SupplierRecord[] = [
  { id: 'SUP-01', name: 'HTI Blok Utara', planned: 4200, delivered: 4080, eta: 'Hari ini · 14:30', etaHours: 2.5, routeStage: 'Approaching Gate', otif: 97.1, moisture: 48.2, quality: 'Accepted', status: 'normal' },
  { id: 'SUP-02', name: 'HTI Blok Timur', planned: 3600, delivered: 2880, eta: 'Hari ini · 18:15', etaHours: 6.2, routeStage: 'In Transit', otif: 80.0, moisture: 52.6, quality: 'Hold', status: 'warning' },
  { id: 'SUP-03', name: 'Sawmill Partner A', planned: 1800, delivered: 1760, eta: 'Besok · 07:00', etaHours: 18.8, routeStage: 'Queued', otif: 97.8, moisture: 41.4, quality: 'Accepted', status: 'normal' },
  { id: 'SUP-04', name: 'Sawmill Partner B', planned: 1500, delivered: 930, eta: 'Terlambat 9 jam', etaHours: -9, routeStage: 'Delayed', otif: 62.0, moisture: 55.8, quality: 'Hold', status: 'critical' },
  { id: 'SUP-05', name: 'Wood Waste Collector', planned: 1250, delivered: 1215, eta: 'Besok · 11:30', etaHours: 22.3, routeStage: 'Queued', otif: 97.2, moisture: 37.9, quality: 'Accepted', status: 'normal' },
];

const equipmentBase: EquipmentRecord[] = [
  { id: 'EQ-CHP-01', name: 'Wood Chipper Line 1', area: 'Size Reduction', load: 82, health: 94, status: 'Running', downtimeMin: 0, bottleneckLoss: 0.0, action: 'Normal watch' },
  { id: 'EQ-DYR-01', name: 'Rotary Drum Dryer', area: 'Drying', load: 91, health: 76, status: 'Warning', downtimeMin: 18, bottleneckLoss: 0.9, action: 'Inspect burner & bearing' },
  { id: 'EQ-HMM-02', name: 'Hammer Mill Line 2', area: 'Grinding', load: 88, health: 89, status: 'Running', downtimeMin: 0, bottleneckLoss: 0.2, action: 'Routine watch' },
  { id: 'EQ-PLM-03', name: 'Pellet Mill Line 3', area: 'Pelletizing', load: 96, health: 71, status: 'Warning', downtimeMin: 24, bottleneckLoss: 1.1, action: 'Plan die change' },
  { id: 'EQ-BLR-01', name: 'Grate-Fired Boiler', area: 'PLTBM', load: 93, health: 91, status: 'Running', downtimeMin: 0, bottleneckLoss: 0.1, action: 'Combustion tuning only' },
  { id: 'EQ-STG-01', name: 'Steam Turbine Generator', area: 'PLTBM', load: 89, health: 96, status: 'Running', downtimeMin: 0, bottleneckLoss: 0.0, action: 'Stable' },
];

interface ScenarioProfile {
  pelletFactor: number;
  powerFactor: number;
  supplyFactor: number;
  approvedScheduleFactor: number;
  rawMoistureTarget: number;
  availabilityTarget: number;
  deliveryFactor: number;
}

function getScenarioProfile(scenario: ScenarioId): ScenarioProfile {
  switch (scenario) {
    case 'supply-delay':
      return { pelletFactor: 0.95, powerFactor: 0.985, supplyFactor: 0.94, approvedScheduleFactor: 1, rawMoistureTarget: 52.2, availabilityTarget: 90.8, deliveryFactor: 0.42 };
    case 'plant-derating':
      return { pelletFactor: 0.91, powerFactor: 0.78, supplyFactor: 0.94, approvedScheduleFactor: 0.95, rawMoistureTarget: 50.4, availabilityTarget: 84.8, deliveryFactor: 0.9 };
    case 'high-demand':
      return { pelletFactor: 1.045, powerFactor: 1.015, supplyFactor: 1.05, approvedScheduleFactor: 1.08, rawMoistureTarget: 49.6, availabilityTarget: 92.0, deliveryFactor: 1.12 };
    default:
      return { pelletFactor: 1, powerFactor: 1, supplyFactor: 1, approvedScheduleFactor: 1, rawMoistureTarget: 49.5, availabilityTarget: 91.6, deliveryFactor: 1 };
  }
}

function calculateProcess(sequence: number, scenario: ScenarioId, previous?: LiveSnapshot) {
  const profile = getScenarioProfile(scenario);
  const rawMoistureTarget = profile.rawMoistureTarget + signal(sequence, 0.8) * 0.7;
  const rawMoisture = previous
    ? smooth(previous.operation.rawMoisture, rawMoistureTarget, 0.11)
    : rawMoistureTarget;

  const dryerPenalty = clamp(1 - Math.max(0, rawMoisture - 50) * 0.009, 0.88, 1.015);
  const rotatingEquipmentFactor = clamp(0.992 + signal(sequence, 1.9) * 0.012, 0.955, 1.012);
  const targetPelletRate = PELLET_DESIGN_RATE_TPH * profile.pelletFactor * dryerPenalty * rotatingEquipmentFactor;
  const pelletRate = previous
    ? smooth(previous.operation.pelletRate, targetPelletRate, 0.22)
    : targetPelletRate;

  const pelletFeedstockRate = PELLET_RAW_WOOD_RATE_TPH * (pelletRate / PELLET_DESIGN_RATE_TPH) * clamp(1 + signal(sequence, 2.4) * 0.01, 0.97, 1.03);
  const pltbmFuelRateTarget = PLTBM_WOOD_WASTE_RATE_TPH * profile.powerFactor * clamp(1 + signal(sequence, 3.1) * 0.025, 0.94, 1.05);
  const pltbmFuelRate = previous
    ? smooth(previous.operation.pltbmFuelRate, pltbmFuelRateTarget, 0.18)
    : pltbmFuelRateTarget;
  const totalFeedstockRate = pelletFeedstockRate + pltbmFuelRate;

  const steamExtractionPenalty = Math.max(0, rawMoisture - 49.5) * 0.024;
  const grossPowerTarget = 6.34 * profile.powerFactor - steamExtractionPenalty + signal(sequence, 4.2) * 0.055;
  const grossPower = previous
    ? smooth(previous.operation.grossPower, clamp(grossPowerTarget, 3.8, PLTBM_GROSS_CAPACITY_MWE), 0.2)
    : clamp(grossPowerTarget, 3.8, PLTBM_GROSS_CAPACITY_MWE);

  const loadFraction = grossPower / PLTBM_GROSS_CAPACITY_MWE;
  const auxiliaryRatio = clamp(8.2 + (1 - loadFraction) * 3.8 + Math.max(0, rawMoisture - 50) * 0.10 + signal(sequence, 5.1) * 0.12, 8.1, 11.6);
  const auxiliaryPower = grossPower * auxiliaryRatio / 100;
  const plantLoad = clamp(pelletRate * SPECIFIC_ELECTRICITY_KWH_PER_TON / 1000 + Math.max(0, rawMoisture - 50) * 0.008, 3.5, 5.65);
  const commonLoad = 0.10 + signal(sequence, 6.4) * 0.008;
  const exportablePower = grossPower - auxiliaryPower - plantLoad - commonLoad;

  const productMoistureTarget = 8.72 + Math.max(0, rawMoisture - 49) * 0.055 + (1 - dryerPenalty) * 2.2 + signal(sequence, 7.2) * 0.08;
  const productMoisture = previous
    ? smooth(previous.operation.moisture, clamp(productMoistureTarget, 8.15, 10.45), 0.16)
    : clamp(productMoistureTarget, 8.15, 10.45);
  const qualityTarget = clamp(96.45 - Math.max(0, productMoisture - 8.9) * 4.5 - Math.max(0, 0.98 - rotatingEquipmentFactor) * 35 + signal(sequence, 12.4) * 0.28, 91.5, 97.5);
  const qualityPass = previous
    ? smooth(previous.operation.qualityPass, qualityTarget, 0.12)
    : qualityTarget;

  const yieldTarget = clamp(91.2 - Math.max(0, rawMoisture - 50) * 0.32 - Math.max(0, productMoisture - 9.2) * 0.45, 87.5, 92.3);
  const yieldValue = previous ? smooth(previous.operation.yield, yieldTarget, 0.1) : yieldTarget;
  const availabilityTarget = profile.availabilityTarget + signal(sequence, 8.7) * 0.16;
  const availability = previous ? smooth(previous.operation.availability, availabilityTarget, 0.045) : availabilityTarget;
  const thermalLoad = clamp(34.88 * (pelletRate / PELLET_DESIGN_RATE_TPH) * (1 + (rawMoisture - 50) * 0.018), 25, 39.5);

  return {
    rawMoisture,
    pelletRate,
    pelletFeedstockRate,
    pltbmFuelRate,
    totalFeedstockRate,
    grossPower,
    auxiliaryRatio,
    auxiliaryPower,
    plantLoad,
    commonLoad,
    exportablePower,
    productMoisture,
    qualityPass,
    yieldValue,
    availability,
    thermalLoad,
  };
}

function createHistory(now: Date, scenario: ScenarioId, initialCoverage: number, productionToday: number): LivePoint[] {
  const history: LivePoint[] = [];
  let previousPellet = PELLET_DESIGN_RATE_TPH * 0.985;
  let previousGross = 6.25;
  let previousQuality = 96.3;
  let cumulativeProduction = Math.max(0, productionToday - PELLET_DESIGN_RATE_TPH * 4);

  for (let index = 0; index < HISTORY_POINTS; index += 1) {
    const sequence = index - HISTORY_POINTS;
    const profile = getScenarioProfile(scenario);
    const rawMoisture = profile.rawMoistureTarget + signal(sequence, 0.8) * 0.75;
    const dryerPenalty = clamp(1 - Math.max(0, rawMoisture - 50) * 0.009, 0.89, 1.01);
    const pelletTarget = PELLET_DESIGN_RATE_TPH * profile.pelletFactor * dryerPenalty * (0.99 + signal(sequence, 1.9) * 0.01);
    previousPellet = smooth(previousPellet, pelletTarget, 0.22);
    const steamPenalty = Math.max(0, rawMoisture - 49.5) * 0.024;
    previousGross = smooth(previousGross, clamp(6.34 * profile.powerFactor - steamPenalty + signal(sequence, 4.2) * 0.055, 3.8, 6.5), 0.2);
    const auxRatio = clamp(8.4 + (1 - previousGross / 6.5) * 3.2, 8.2, 11.5);
    const auxiliaryPower = previousGross * auxRatio / 100;
    const plantLoad = previousPellet * SPECIFIC_ELECTRICITY_KWH_PER_TON / 1000;
    const exportable = previousGross - auxiliaryPower - plantLoad - 0.10;
    const productMoisture = clamp(8.72 + Math.max(0, rawMoisture - 49) * 0.055 + signal(sequence, 7.2) * 0.08, 8.2, 10.2);
    previousQuality = smooth(previousQuality, clamp(96.45 - Math.max(0, productMoisture - 8.9) * 4.5 + signal(sequence, 12.4) * 0.28, 92, 97.5), 0.16);
    cumulativeProduction += previousPellet * SIMULATED_MINUTES_PER_TICK / 60;
    const timestamp = new Date(now.getTime() - (HISTORY_POINTS - 1 - index) * SIMULATED_MINUTES_PER_TICK * 60_000);
    history.push({
      time: timestamp.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      epoch: timestamp.getTime(),
      coverage: round(initialCoverage + (HISTORY_POINTS - index) * 0.006 + signal(sequence, 9.2) * 0.035, 2),
      productionToday: round(cumulativeProduction, 1),
      pelletRate: round(previousPellet, 2),
      grossPower: round(previousGross, 3),
      netPower: round(exportable, 3),
      feedstockRate: round(previousPellet * 2 + PLTBM_WOOD_WASTE_RATE_TPH * profile.powerFactor, 2),
      rawMoisture: round(rawMoisture, 2),
      moisture: round(productMoisture, 2),
      qualityPass: round(previousQuality, 2),
      auxiliaryPower: round(auxiliaryPower, 3),
      plantLoad: round(plantLoad, 3),
      availability: round(profile.availabilityTarget + signal(sequence, 8.7) * 0.12, 2),
    });
  }
  return history;
}

function initialSnapshot(scenario: ScenarioId): LiveSnapshot {
  const now = new Date();
  const process = calculateProcess(0, scenario);
  const accepted = 74_000;
  const reserved = 3_200;
  const committed = 2_700;
  const usable = accepted - reserved - committed;
  const hold = 4_100;
  const rework = 760;
  const rejected = 310;
  const incoming = 27_000;
  const planned = PLANNED_DAILY_RAW_WOOD * getScenarioProfile(scenario).approvedScheduleFactor;
  const actualRunRate = process.totalFeedstockRate * 24;
  const p90 = Math.max(planned * 1.105, actualRunRate * 1.025);
  const stress = Math.max(planned, p90);
  const plannedCoverage = usable / planned;
  const actualCoverage = usable / actualRunRate;
  const stressCoverage = usable / stress;
  const official = Math.min(plannedCoverage, actualCoverage, stressCoverage);

  const elapsedHours = now.getHours() + now.getMinutes() / 60;
  const productionToday = process.pelletRate * elapsedHours * 0.93;
  const pelletTargetRate = scenario === 'high-demand' ? 39.2 : PELLET_DESIGN_RATE_TPH;
  const targetToday = pelletTargetRate * elapsedHours;
  const day = now.getDate();
  const productionMtd = Math.max(0, day - 1) * 870 + productionToday;
  const targetMtd = Math.max(0, day - 1) * 900 + targetToday;
  const elapsedYearDays = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 86_400_000) + 1;
  const productionYtd = 300_000 * (elapsedYearDays / 365) * 0.982;
  const targetYtd = 300_000 * (elapsedYearDays / 365);
  const history = createHistory(now, scenario, official, productionToday);

  return {
    timestamp: now,
    sequence: 0,
    scenario,
    stock: { accepted, reserved, committed, usable, hold, rework, rejected, incoming, pellet: 18_450 },
    consumption: { planned: round(planned), actualRunRate: round(actualRunRate), p90: round(p90), stress: round(stress) },
    coverage: {
      planned: round(plannedCoverage, 2),
      actual: round(actualCoverage, 2),
      stress: round(stressCoverage, 2),
      official: round(official, 2),
      projectedStockoutDays: Math.max(1, Math.floor((usable + incoming) / stress)),
      deficit30: round(Math.max(0, stress * 30 - usable - incoming), 0),
      deficit90: round(Math.max(0, stress * 90 - usable - incoming), 0),
    },
    operation: {
      pelletRate: round(process.pelletRate, 2),
      pelletTargetRate,
      productionToday: round(productionToday, 1),
      targetToday: round(targetToday, 1),
      productionMtd: round(productionMtd, 1),
      targetMtd: round(targetMtd, 1),
      productionYtd: round(productionYtd, 1),
      targetYtd: round(targetYtd, 1),
      yield: round(process.yieldValue, 2),
      qualityPass: round(process.qualityPass, 2),
      moisture: round(process.productMoisture, 2),
      rawMoisture: round(process.rawMoisture, 2),
      totalFeedstockRate: round(process.totalFeedstockRate, 2),
      pelletFeedstockRate: round(process.pelletFeedstockRate, 2),
      pltbmFuelRate: round(process.pltbmFuelRate, 2),
      thermalLoad: round(process.thermalLoad, 2),
      grossPower: round(process.grossPower, 3),
      auxiliaryPower: round(process.auxiliaryPower, 3),
      auxiliaryRatio: round(process.auxiliaryRatio, 2),
      plantLoad: round(process.plantLoad, 3),
      commonLoad: round(process.commonLoad, 3),
      exportablePower: round(process.exportablePower, 3),
      reserveMargin: round(process.exportablePower, 3),
      availability: round(process.availability, 2),
      downtimeMin: scenario === 'plant-derating' ? 112 : 42,
      lostPellet: round(Math.max(0, targetToday - productionToday), 1),
      lostEnergy: scenario === 'plant-derating' ? 8.7 : 2.9,
      dataLatencySec: 1.6,
    },
    finance: {
      revenue: 39_000_000,
      opex: 21_167_500,
      budgetOpex: 20_500_000,
      costPerTon: 70.56,
      costPerKwh: 406.2,
      operatingCashFlow: 15_206_250,
      dscr: 1.48,
    },
    history,
    suppliers: suppliersBase,
    equipment: equipmentBase,
  };
}

function evolveSuppliers(previous: SupplierRecord[], sequence: number, scenario: ScenarioId): SupplierRecord[] {
  const profile = getScenarioProfile(scenario);
  return previous.map((supplier, index) => {
    const isDelayed = scenario === 'supply-delay' && (index === 1 || index === 3);
    const progress = isDelayed ? (index === 3 ? 0 : 1.5) : 4 + index * 1.2 + Math.max(0, signal(sequence, index + 0.4)) * 3;
    const delivered = Math.min(supplier.planned, supplier.delivered + progress * profile.deliveryFactor);
    const fulfilment = supplier.planned > 0 ? delivered / supplier.planned * 100 : 0;
    const moisture = clamp(supplier.moisture + signal(sequence, index + 1.2) * 0.06, 35, 58);
    const quality = moisture > 54 ? 'Hold' : supplier.quality === 'Rejected' ? 'Rejected' : moisture > 51.5 ? 'Hold' : 'Accepted';
    const otif = clamp(smooth(supplier.otif, isDelayed ? 65 : Math.min(99, fulfilment), 0.05), 45, 99.5);
    const status = isDelayed || otif < 70 ? 'critical' : otif < 90 || quality === 'Hold' ? 'warning' : 'normal';
    const etaHours = isDelayed ? (index === 3 ? -18 : -7) : Math.max(0.5, supplier.etaHours - SIMULATED_MINUTES_PER_TICK / 60);
    const routeStage: SupplierRecord['routeStage'] = isDelayed ? 'Delayed' : etaHours < 4 ? 'Approaching Gate' : etaHours < 16 ? 'In Transit' : 'Queued';
    const eta = isDelayed ? (index === 3 ? 'Terlambat 18 jam' : 'Terlambat 7 jam') : etaHours < 4 ? 'Mendekati gate' : supplier.eta;
    return { ...supplier, delivered: round(delivered, 0), otif: round(otif, 1), moisture: round(moisture, 1), quality, status, eta, etaHours: round(etaHours, 1), routeStage };
  });
}

function evolveEquipment(previous: EquipmentRecord[], process: ReturnType<typeof calculateProcess>, scenario: ScenarioId, sequence: number): EquipmentRecord[] {
  const pelletLoad = process.pelletRate / PELLET_DESIGN_RATE_TPH * 100;
  const powerLoad = process.grossPower / PLTBM_GROSS_CAPACITY_MWE * 100;
  return previous.map((equipment) => {
    let targetLoad = equipment.load;
    if (equipment.id === 'EQ-DYR-01') targetLoad = clamp(process.thermalLoad / 34.88 * 91, 65, 100);
    if (equipment.id === 'EQ-PLM-03') targetLoad = clamp(pelletLoad, 55, 100);
    if (equipment.id === 'EQ-HMM-02' || equipment.id === 'EQ-CHP-01') targetLoad = clamp(pelletLoad * 0.92, 50, 99);
    if (equipment.id === 'EQ-BLR-01' || equipment.id === 'EQ-STG-01') targetLoad = clamp(powerLoad, 55, 100);

    const isDeratedTurbine = scenario === 'plant-derating' && equipment.id === 'EQ-STG-01';
    const targetHealth = isDeratedTurbine ? 62 : equipment.id === 'EQ-DYR-01' ? 76 : equipment.id === 'EQ-PLM-03' ? 72 : equipment.health;
    const load = smooth(equipment.load, targetLoad + signal(sequence, equipment.id.length) * 0.45, 0.18);
    const health = smooth(equipment.health, targetHealth, 0.025);
    const status = isDeratedTurbine ? 'Warning' : health < 70 || load > 97 ? 'Warning' : 'Running';
    const downtimeMin = isDeratedTurbine ? equipment.downtimeMin + SIMULATED_MINUTES_PER_TICK : equipment.downtimeMin;
    const bottleneckLoss = status === 'Running' ? Math.max(0, (load - 94) * 0.08 + (85 - health) * 0.03) : Math.max(0.4, (100 - health) * 0.03 + (load - 88) * 0.06);
    const action = isDeratedTurbine ? 'Prioritaskan inspeksi vibration & governor' : equipment.id === 'EQ-DYR-01' ? 'Periksa burner, seal, dan bearing' : equipment.id === 'EQ-PLM-03' ? 'Jadwalkan die change & roller alignment' : equipment.id === 'EQ-BLR-01' ? 'Fine tune combustion control' : 'Normal watch';
    return { ...equipment, load: round(clamp(load, 0, 100), 0), health: round(clamp(health, 0, 100), 0), status, downtimeMin: round(downtimeMin, 0), bottleneckLoss: round(bottleneckLoss, 2), action };
  });
}

function evolveSnapshot(previous: LiveSnapshot, scenario: ScenarioId): LiveSnapshot {
  const sequence = previous.sequence + 1;
  const now = new Date(previous.timestamp.getTime() + SIMULATED_MINUTES_PER_TICK * 60_000);
  const profile = getScenarioProfile(scenario);
  const process = calculateProcess(sequence, scenario, previous);
  const tickHours = SIMULATED_MINUTES_PER_TICK / 60;
  const consumedThisTick = process.totalFeedstockRate * tickHours;

  const deliveryCycle = scenario === 'supply-delay' ? 120 : 72;
  const deliveryEvent = sequence % deliveryCycle === 0;
  const confirmedEvent = sequence % 96 === 0;
  const deliveredQuantity = deliveryEvent ? round((scenario === 'supply-delay' ? 520 : 1180) * profile.deliveryFactor, 0) : 0;
  const newlyConfirmed = confirmedEvent ? round(1350 * profile.deliveryFactor, 0) : 0;

  const accepted = Math.max(0, previous.stock.accepted - consumedThisTick + deliveredQuantity);
  const reserved = previous.stock.reserved;
  const committed = previous.stock.committed;
  const usable = Math.max(0, accepted - reserved - committed);
  const incoming = Math.max(0, previous.stock.incoming - deliveredQuantity + newlyConfirmed);
  const hold = clamp(previous.stock.hold + signal(sequence, 2.7) * 12 + (scenario === 'supply-delay' ? 3 : -1), 2500, 5600);
  const rework = clamp(previous.stock.rework + signal(sequence, 3.4) * 3, 500, 950);
  const rejected = clamp(previous.stock.rejected + Math.max(0, process.rawMoisture - 54) * 0.6, 250, 520);
  const pelletStock = Math.max(0, previous.stock.pellet + process.pelletRate * tickHours - 2.5);

  const planned = PLANNED_DAILY_RAW_WOOD * profile.approvedScheduleFactor;
  const actualRunRate = process.totalFeedstockRate * 24;
  const p90Target = Math.max(planned * 1.105, actualRunRate * 1.025) * (1 + Math.max(0, signal(sequence, 10.2)) * 0.004);
  const p90 = smooth(previous.consumption.p90, p90Target, 0.008);
  const stress = Math.max(planned, p90);
  const plannedCoverage = usable / planned;
  const actualCoverage = usable / actualRunRate;
  const stressCoverage = usable / stress;
  const official = Math.min(plannedCoverage, actualCoverage, stressCoverage);

  const pelletTargetRate = scenario === 'high-demand' ? 39.2 : PELLET_DESIGN_RATE_TPH;
  const productionIncrement = process.pelletRate * tickHours;
  const targetIncrement = pelletTargetRate * tickHours;
  const dayChanged = now.getDate() !== previous.timestamp.getDate() || now.getMonth() !== previous.timestamp.getMonth();
  const monthChanged = now.getMonth() !== previous.timestamp.getMonth() || now.getFullYear() !== previous.timestamp.getFullYear();
  const yearChanged = now.getFullYear() !== previous.timestamp.getFullYear();
  const productionToday = dayChanged ? productionIncrement : previous.operation.productionToday + productionIncrement;
  const targetToday = dayChanged ? targetIncrement : previous.operation.targetToday + targetIncrement;
  const productionMtd = monthChanged ? productionIncrement : previous.operation.productionMtd + productionIncrement;
  const targetMtd = monthChanged ? targetIncrement : previous.operation.targetMtd + targetIncrement;
  const productionYtd = yearChanged ? productionIncrement : previous.operation.productionYtd + productionIncrement;
  const targetYtd = yearChanged ? targetIncrement : previous.operation.targetYtd + targetIncrement;

  const downtimeIncrement = scenario === 'plant-derating' ? SIMULATED_MINUTES_PER_TICK : process.pelletRate < pelletTargetRate * 0.9 ? 1 : 0;
  const downtimeMin = previous.operation.downtimeMin + downtimeIncrement;
  const lostPellet = Math.max(0, targetToday - productionToday);
  const theoreticalPower = PLTBM_GROSS_CAPACITY_MWE * tickHours;
  const actualPower = process.grossPower * tickHours;
  const lostEnergy = previous.operation.lostEnergy + Math.max(0, theoreticalPower - actualPower);
  const dataLatencySec = clamp(1.5 + signal(sequence, 11.1) * 0.38 + (scenario === 'supply-delay' ? 0.12 : 0), 0.8, 2.5);

  const lastPoint: LivePoint = {
    time: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    epoch: now.getTime(),
    coverage: round(official, 2),
    productionToday: round(productionToday, 1),
    pelletRate: round(process.pelletRate, 2),
    grossPower: round(process.grossPower, 3),
    netPower: round(process.exportablePower, 3),
    feedstockRate: round(process.totalFeedstockRate, 2),
    rawMoisture: round(process.rawMoisture, 2),
    moisture: round(process.productMoisture, 2),
    qualityPass: round(process.qualityPass, 2),
    auxiliaryPower: round(process.auxiliaryPower, 3),
    plantLoad: round(process.plantLoad, 3),
    availability: round(process.availability, 2),
  };
  const history = [...previous.history.slice(-(HISTORY_POINTS - 1)), lastPoint];

  const throughputFactor = process.pelletRate / PELLET_DESIGN_RATE_TPH;
  const opex = 21_167_500 * (0.985 + throughputFactor * 0.015 + (scenario === 'high-demand' ? 0.02 : 0));
  const suppliers = evolveSuppliers(previous.suppliers, sequence, scenario);
  const equipment = evolveEquipment(previous.equipment, process, scenario, sequence);

  return {
    timestamp: now,
    sequence,
    scenario,
    stock: {
      accepted: round(accepted, 0), reserved, committed, usable: round(usable, 0), hold: round(hold, 0),
      rework: round(rework, 0), rejected: round(rejected, 0), incoming: round(incoming, 0), pellet: round(pelletStock, 0),
    },
    consumption: { planned: round(planned), actualRunRate: round(actualRunRate), p90: round(p90), stress: round(stress) },
    coverage: {
      planned: round(plannedCoverage, 2), actual: round(actualCoverage, 2), stress: round(stressCoverage, 2), official: round(official, 2),
      projectedStockoutDays: Math.max(1, Math.floor((usable + incoming) / stress)),
      deficit30: round(Math.max(0, stress * 30 - usable - incoming), 0),
      deficit90: round(Math.max(0, stress * 90 - usable - incoming), 0),
    },
    operation: {
      pelletRate: round(process.pelletRate, 2), pelletTargetRate,
      productionToday: round(productionToday, 1), targetToday: round(targetToday, 1),
      productionMtd: round(productionMtd, 1), targetMtd: round(targetMtd, 1),
      productionYtd: round(productionYtd, 1), targetYtd: round(targetYtd, 1),
      yield: round(process.yieldValue, 2), qualityPass: round(process.qualityPass, 2), moisture: round(process.productMoisture, 2),
      rawMoisture: round(process.rawMoisture, 2), totalFeedstockRate: round(process.totalFeedstockRate, 2),
      pelletFeedstockRate: round(process.pelletFeedstockRate, 2), pltbmFuelRate: round(process.pltbmFuelRate, 2), thermalLoad: round(process.thermalLoad, 2),
      grossPower: round(process.grossPower, 3), auxiliaryPower: round(process.auxiliaryPower, 3), auxiliaryRatio: round(process.auxiliaryRatio, 2),
      plantLoad: round(process.plantLoad, 3), commonLoad: round(process.commonLoad, 3), exportablePower: round(process.exportablePower, 3),
      reserveMargin: round(process.exportablePower, 3), availability: round(process.availability, 2), downtimeMin: round(downtimeMin, 0),
      lostPellet: round(lostPellet, 1), lostEnergy: round(lostEnergy, 2), dataLatencySec: round(dataLatencySec, 2),
    },
    finance: {
      revenue: previous.finance.revenue,
      opex: round(opex, 0),
      budgetOpex: previous.finance.budgetOpex,
      costPerTon: previous.finance.costPerTon,
      costPerKwh: previous.finance.costPerKwh,
      operatingCashFlow: previous.finance.operatingCashFlow,
      dscr: previous.finance.dscr,
    },
    history,
    suppliers,
    equipment,
  };
}

export function useLiveSimulation() {
  const [scenario, setScenario] = useState<ScenarioId>('normal');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const scenarioRef = useRef<ScenarioId>('normal');
  const [snapshot, setSnapshot] = useState<LiveSnapshot>(() => initialSnapshot('normal'));

  useEffect(() => {
    scenarioRef.current = scenario;
    setSnapshot((current) => ({ ...current, scenario }));
  }, [scenario]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSnapshot((current) => evolveSnapshot(current, scenarioRef.current));
    }, Math.max(350, 2200 / speed));
    return () => window.clearInterval(interval);
  }, [running, speed]);

  const refresh = () => {
    setSnapshot((current) => evolveSnapshot(current, scenarioRef.current));
  };

  const state = useMemo(() => ({ snapshot, scenario, running, speed }), [snapshot, scenario, running, speed]);
  return { ...state, setScenario, setRunning, setSpeed, refresh };
}
