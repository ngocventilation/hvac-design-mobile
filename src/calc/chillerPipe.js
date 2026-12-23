/**
 * Chilled Water Pipe Sizing & Friction Loss Engine (ASHRAE Fundamentals Ch. 22)
 * Uses exact Darcy-Weisbach + Colebrook-White iteration (shared with ductSizing.js).
 *
 * Reference water properties at ~10°C (CHW 7/12°C avg):
 *   rho = 999.7 kg/m³
 *   cp  = 4.192 kJ/(kg·K)
 *   mu  = 1.307e-3 Pa·s (dynamic viscosity)
 */
import { colebrookFrictionFactor } from './ductSizing.js';

export const WATER_RHO = 999.7; // kg/m³
export const WATER_CP_KJ = 4.192; // kJ/(kg·K)
export const WATER_MU = 1.307e-3; // Pa·s at ~10°C
export const G_ACCEL = 9.80665;

export const CHILLER_MATERIALS = [
  {
    id: 'steel_sch40',
    label: 'Thép đen SCH40',
    roughnessMm: 0.045,
    sizes: [
      { dn: 'DN15', label: 'DN15 (½")', odMm: 21.3, idMm: 15.8, insulMm: 19 },
      { dn: 'DN20', label: 'DN20 (¾")', odMm: 26.7, idMm: 20.9, insulMm: 19 },
      { dn: 'DN25', label: 'DN25 (1")', odMm: 33.4, idMm: 26.6, insulMm: 19 },
      { dn: 'DN32', label: 'DN32 (1¼")', odMm: 42.2, idMm: 35.1, insulMm: 25 },
      { dn: 'DN40', label: 'DN40 (1½")', odMm: 48.3, idMm: 40.9, insulMm: 25 },
      { dn: 'DN50', label: 'DN50 (2")', odMm: 60.3, idMm: 52.5, insulMm: 25 },
      { dn: 'DN65', label: 'DN65 (2½")', odMm: 73.0, idMm: 62.7, insulMm: 25 },
      { dn: 'DN80', label: 'DN80 (3")', odMm: 88.9, idMm: 77.9, insulMm: 32 },
      { dn: 'DN100', label: 'DN100 (4")', odMm: 114.3, idMm: 102.3, insulMm: 32 },
      { dn: 'DN125', label: 'DN125 (5")', odMm: 141.3, idMm: 128.2, insulMm: 32 },
      { dn: 'DN150', label: 'DN150 (6")', odMm: 168.3, idMm: 154.1, insulMm: 32 },
      { dn: 'DN200', label: 'DN200 (8")', odMm: 219.1, idMm: 202.7, insulMm: 38 },
      { dn: 'DN250', label: 'DN250 (10")', odMm: 273.0, idMm: 254.5, insulMm: 38 },
      { dn: 'DN300', label: 'DN300 (12")', odMm: 323.9, idMm: 303.2, insulMm: 38 },
    ],
  },
  {
    id: 'ppr_pn16',
    label: 'Ống PPR (PN16)',
    roughnessMm: 0.007,
    sizes: [
      { dn: 'Ø20', label: 'PPR Ø20', odMm: 20, idMm: 14.4, insulMm: 19 },
      { dn: 'Ø25', label: 'PPR Ø25', odMm: 25, idMm: 18.0, insulMm: 19 },
      { dn: 'Ø32', label: 'PPR Ø32', odMm: 32, idMm: 23.2, insulMm: 19 },
      { dn: 'Ø40', label: 'PPR Ø40', odMm: 40, idMm: 29.0, insulMm: 25 },
      { dn: 'Ø50', label: 'PPR Ø50', odMm: 50, idMm: 36.2, insulMm: 25 },
      { dn: 'Ø63', label: 'PPR Ø63', odMm: 63, idMm: 45.8, insulMm: 25 },
      { dn: 'Ø75', label: 'PPR Ø75', odMm: 75, idMm: 54.4, insulMm: 25 },
      { dn: 'Ø90', label: 'PPR Ø90', odMm: 90, idMm: 65.4, insulMm: 32 },
      { dn: 'Ø110', label: 'PPR Ø110', odMm: 110, idMm: 79.8, insulMm: 32 },
      { dn: 'Ø125', label: 'PPR Ø125', odMm: 125, idMm: 90.8, insulMm: 32 },
      { dn: 'Ø160', label: 'PPR Ø160', odMm: 160, idMm: 116.2, insulMm: 32 },
    ],
  },
  {
    id: 'copper_l',
    label: 'Ống đồng (Type L)',
    roughnessMm: 0.0015,
    sizes: [
      { dn: 'DN15', label: 'Cu 5/8" (15.9)', odMm: 15.9, idMm: 13.8, insulMm: 19 },
      { dn: 'DN20', label: 'Cu 7/8" (22.2)', odMm: 22.2, idMm: 19.9, insulMm: 19 },
      { dn: 'DN25', label: 'Cu 1-1/8" (28.6)', odMm: 28.6, idMm: 26.0, insulMm: 19 },
      { dn: 'DN32', label: 'Cu 1-3/8" (34.9)', odMm: 34.9, idMm: 32.1, insulMm: 25 },
      { dn: 'DN40', label: 'Cu 1-5/8" (41.3)', odMm: 41.3, idMm: 38.2, insulMm: 25 },
      { dn: 'DN50', label: 'Cu 2-1/8" (54.0)', odMm: 54.0, idMm: 50.4, insulMm: 25 },
      { dn: 'DN65', label: 'Cu 2-5/8" (66.7)', odMm: 66.7, idMm: 62.6, insulMm: 25 },
      { dn: 'DN80', label: 'Cu 3-1/8" (79.4)', odMm: 79.4, idMm: 74.8, insulMm: 32 },
      { dn: 'DN100', label: 'Cu 4-1/8" (104.8)', odMm: 104.8, idMm: 99.2, insulMm: 32 },
    ],
  },
];

export const CHILLER_PRESETS = [
  { id: 'fcu_7', label: 'FCU 7 kW', coolingKw: 7.1, deltaTC: 5, lengthM: 12 },
  { id: 'ahu_35', label: 'AHU 35 kW', coolingKw: 35, deltaTC: 5, lengthM: 30 },
  { id: 'zone_100', label: 'Zone 100 kW', coolingKw: 100, deltaTC: 5, lengthM: 45 },
  { id: 'ch_100rt', label: 'Chiller 100 RT', coolingKw: 351.7, deltaTC: 5, lengthM: 60 },
  { id: 'ch_250rt', label: 'Chiller 250 RT', coolingKw: 879.2, deltaTC: 6, lengthM: 80 },
];

/**
 * Flow rate Q (L/s) from cooling capacity (kW) and water ΔT (°C).
 * Q_m3s = P_kW / (rho * cp_kJ * ΔT)  ->  Q_Ls = Q_m3s * 1000
 */
export function flowLsFromCoolingKw(coolingKw, deltaTC = 5) {
  const dt = Math.max(1, Number(deltaTC) || 5);
  return (Math.max(0, Number(coolingKw) || 0) * 1000) / (WATER_RHO * WATER_CP_KJ * dt);
}

/**
 * Compute Darcy-Weisbach hydraulic metrics for a single nominal pipe size.
 */
export function calcPipeMetrics(flowLs, size, roughnessMm = 0.045) {
  const qM3s = Math.max(0, flowLs) / 1000;
  const dM = size.idMm / 1000;
  const areaM2 = (Math.PI * dM * dM) / 4;
  const velocityMs = qM3s / areaM2;
  const re = (WATER_RHO * velocityMs * dM) / WATER_MU;
  const relRough = (roughnessMm / 1000) / dM;
  const f = colebrookFrictionFactor(re, relRough);
  const frictionPaPerM = (f / dM) * (0.5 * WATER_RHO * velocityMs * velocityMs);
  const headMPer100m = (frictionPaPerM * 100) / (WATER_RHO * G_ACCEL);
  const ftPer100ft = headMPer100m; // dimensionless slope * 100!

  return {
    ...size,
    areaM2,
    velocityMs,
    reynolds: re,
    frictionFactor: f,
    frictionPaPerM,
    headMPer100m,
    ftPer100ft,
  };
}

/**
 * Evaluate ASHRAE water velocity & friction limits.
 */
export function evaluatePipeStatus(metrics) {
  const isSmall = metrics.idMm <= 55;
  const maxVel = isSmall ? 1.5 : 2.5;
  const warnVel = isSmall ? 1.2 : 2.0;

  if (metrics.velocityMs > maxVel || metrics.frictionPaPerM > 450) {
    return {
      level: 'error',
      label: 'Vượt giới hạn',
      note: `Vận tốc ${metrics.velocityMs.toFixed(2)} m/s hoặc ma sát ${metrics.frictionPaPerM.toFixed(0)} Pa/m quá cao (ồn & xói mòn ống) — nên tăng 1 cỡ ống.`,
    };
  }
  if (metrics.velocityMs > warnVel || metrics.frictionPaPerM > 350) {
    return {
      level: 'warn',
      label: 'Hơi cao',
      note: `Vận tốc ${metrics.velocityMs.toFixed(2)} m/s sát ngưỡng trên khuyến nghị ASHRAE (≤ ${maxVel} m/s).`,
    };
  }
  if (metrics.velocityMs < 0.35) {
    return {
      level: 'warn',
      label: 'Vận tốc thấp',
      note: `Vận tốc ${metrics.velocityMs.toFixed(2)} m/s < 0.35 m/s (dễ đọng cặn/khí, ống có thể dư cỡ).`,
    };
  }
  return {
    level: 'ok',
    label: 'Đạt chuẩn ASHRAE',
    note: `Vận tốc (${metrics.velocityMs.toFixed(2)} m/s) và ma sát (${metrics.frictionPaPerM.toFixed(0)} Pa/m) nằm trong dải tối ưu.`,
  };
}

/**
 * Full chilled water pipe sizing calculation.
 */
export function sizeChillerPipe(input) {
  const mode = input.mode || 'kw'; // 'kw' | 'flow'
  const deltaTC = Math.max(2, Math.min(12, Number(input.deltaTC) || 5));
  const coolingKw = mode === 'kw'
    ? Math.max(0.5, Number(input.coolingKw) || 35)
    : (Math.max(0.05, Number(input.flowLs) || 1.67) * WATER_RHO * WATER_CP_KJ * deltaTC) / 1000;
  const flowLs = mode === 'flow'
    ? Math.max(0.05, Number(input.flowLs) || 1.67)
    : flowLsFromCoolingKw(coolingKw, deltaTC);

  const flowM3h = flowLs * 3.6;
  const flowLpm = flowLs * 60;
  const flowGpm = flowLpm / 3.785411784;

  const material = CHILLER_MATERIALS.find((m) => m.id === input.materialId) || CHILLER_MATERIALS[0];
  const method = input.method || 'friction'; // 'friction' | 'velocity'
  const maxFrictionPaM = Math.max(50, Number(input.maxFrictionPaM) || 250);
  const maxVelocityMs = Math.max(0.5, Number(input.maxVelocityMs) || 1.5);
  const lengthM = Math.max(0, Number(input.lengthM) || 30);
  const fittingAllowancePct = Math.max(0, Math.min(100, Number(input.fittingAllowancePct) ?? 35));
  const pumpEff = Math.max(0.35, Math.min(0.88, Number(input.pumpEff) || 0.70));

  const allMetrics = material.sizes.map((s) => calcPipeMetrics(flowLs, s, material.roughnessMm));

  // Choose recommended index
  let recIdx = allMetrics.length - 1;
  for (let i = 0; i < allMetrics.length; i++) {
    const m = allMetrics[i];
    if (method === 'velocity') {
      if (m.velocityMs <= maxVelocityMs) {
        recIdx = i;
        break;
      }
    } else if (m.frictionPaPerM <= maxFrictionPaM && m.velocityMs <= (m.idMm <= 55 ? 1.5 : 2.5)) {
      recIdx = i;
      break;
    }
  }

  // Allow user manual override via pickedDn
  let activeIdx = recIdx;
  if (input.pickedDn) {
    const found = allMetrics.findIndex((m) => m.dn === input.pickedDn);
    if (found >= 0) activeIdx = found;
  }

  const active = allMetrics[activeIdx];
  const status = evaluatePipeStatus(active);

  // Total friction drop including fitting allowance
  const effectiveLengthM = lengthM * (1 + fittingAllowancePct / 100);
  const totalDropPa = active.frictionPaPerM * effectiveLengthM;
  const totalDropKpa = totalDropPa / 1000;
  const totalHeadM = totalDropPa / (WATER_RHO * G_ACCEL);
  const pumpPowerKw = ((flowLs / 1000) * totalDropPa) / pumpEff / 1000;

  // Neighborhood comparison table (up to 5 rows around activeIdx)
  const start = Math.max(0, Math.min(allMetrics.length - 5, activeIdx - 2));
  const options = allMetrics.slice(start, start + 5);

  return {
    mode,
    coolingKw,
    coolingRt: coolingKw / 3.5168525,
    deltaTC,
    flowLs,
    flowM3h,
    flowLpm,
    flowGpm,
    material,
    active,
    recommendedDn: allMetrics[recIdx].dn,
    options,
    status,
    lengthM,
    effectiveLengthM,
    fittingAllowancePct,
    totalDropPa,
    totalDropKpa,
    totalHeadM,
    pumpPowerKw,
  };
}
