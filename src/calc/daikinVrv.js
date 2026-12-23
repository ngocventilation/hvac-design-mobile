/**
 * Daikin VRV Indoor Unit (FCU) Catalog & Flexible Duct / Diffuser Sizing Engine
 * Standard catalog data (FXSQ-PAVE, FXDQ-PDVE, FXMQ-PAVE, FXFQ-AVM) common in Vietnam.
 * Airflow conversions: 1 m³/min = 16.6667 L/s = 60 m³/h
 */
import { calcRoundDuctMetrics } from './ductSizing.js';

export const VRV_SERIES = [
  {
    id: 'FXSQ',
    name: 'FXSQ-PAVE',
    label: 'Giấu trần ESP TB',
    desc: 'Giấu trần nối ống gió áp suất tĩnh trung bình (30–150 Pa)',
  },
  {
    id: 'FXDQ',
    name: 'FXDQ-PDVE',
    label: 'Giấu trần mỏng',
    desc: 'Giấu trần siêu mỏng, áp suất tĩnh thấp (10–30 Pa)',
  },
  {
    id: 'FXMQ',
    name: 'FXMQ-PAVE',
    label: 'Giấu trần ESP cao',
    desc: 'Giấu trần nối ống gió công suất lớn, áp suất tĩnh cao (50–250 Pa)',
  },
  {
    id: 'FXFQ',
    name: 'FXFQ-AVM',
    label: 'Cassette 4 hướng',
    desc: 'Cassette âm trần đa hướng thổi (không nối ống gió chính)',
  },
];

// Typical flexible duct diameters (mm) stocked in Vietnam
export const STANDARD_FLEX_MM = [100, 125, 150, 200, 250, 300, 350, 400];

export const VRV_DIFFUSER_TYPES = [
  { id: 'sag', label: 'Khuếch tán trần (SAG)', faceVelMs: 2.4, freeRatio: 0.62, kind: 'square' },
  { id: 'slot', label: 'Miệng gió khe (Slot)', faceVelMs: 2.8, freeRatio: 0.50, kind: 'slot' },
  { id: 'grille', label: 'Miệng sọt trứng / Nan', faceVelMs: 2.2, freeRatio: 0.72, kind: 'square' },
  { id: 'rag', label: 'Miệng hồi (RAG)', faceVelMs: 2.0, freeRatio: 0.75, kind: 'square' },
];

export const DAIKIN_VRV_MODELS = [
  // FXSQ-PAVE (Medium ESP Concealed Duct)
  { id: 'FXSQ20PAVE', series: 'FXSQ', model: 'FXSQ20PAVE', cls: 20, hp: 0.8, kw: 2.2, heatKw: 2.5, cmmHi: 9.0, cmmMed: 7.5, cmmLo: 6.5, espPa: '30–150', pipe: 'Ø6.4 / Ø12.7', dim: '245×550×800', flexBranches: 1 },
  { id: 'FXSQ25PAVE', series: 'FXSQ', model: 'FXSQ25PAVE', cls: 25, hp: 1.0, kw: 2.8, heatKw: 3.2, cmmHi: 9.0, cmmMed: 7.5, cmmLo: 6.5, espPa: '30–150', pipe: 'Ø6.4 / Ø12.7', dim: '245×550×800', flexBranches: 2 },
  { id: 'FXSQ32PAVE', series: 'FXSQ', model: 'FXSQ32PAVE', cls: 32, hp: 1.25, kw: 3.6, heatKw: 4.0, cmmHi: 9.5, cmmMed: 8.0, cmmLo: 7.0, espPa: '30–150', pipe: 'Ø6.4 / Ø12.7', dim: '245×550×800', flexBranches: 2 },
  { id: 'FXSQ40PAVE', series: 'FXSQ', model: 'FXSQ40PAVE', cls: 40, hp: 1.5, kw: 4.5, heatKw: 5.0, cmmHi: 15.0, cmmMed: 12.5, cmmLo: 11.0, espPa: '30–150', pipe: 'Ø6.4 / Ø12.7', dim: '245×700×800', flexBranches: 2 },
  { id: 'FXSQ50PAVE', series: 'FXSQ', model: 'FXSQ50PAVE', cls: 50, hp: 2.0, kw: 5.6, heatKw: 6.3, cmmHi: 15.0, cmmMed: 12.5, cmmLo: 11.0, espPa: '30–150', pipe: 'Ø6.4 / Ø12.7', dim: '245×700×800', flexBranches: 2 },
  { id: 'FXSQ63PAVE', series: 'FXSQ', model: 'FXSQ63PAVE', cls: 63, hp: 2.5, kw: 7.1, heatKw: 8.0, cmmHi: 21.0, cmmMed: 18.0, cmmLo: 15.0, espPa: '30–150', pipe: 'Ø9.5 / Ø15.9', dim: '245×1000×800', flexBranches: 3 },
  { id: 'FXSQ80PAVE', series: 'FXSQ', model: 'FXSQ80PAVE', cls: 80, hp: 3.0, kw: 9.0, heatKw: 10.0, cmmHi: 23.0, cmmMed: 19.5, cmmLo: 16.0, espPa: '30–150', pipe: 'Ø9.5 / Ø15.9', dim: '245×1000×800', flexBranches: 3 },
  { id: 'FXSQ100PAVE', series: 'FXSQ', model: 'FXSQ100PAVE', cls: 100, hp: 4.0, kw: 11.2, heatKw: 12.5, cmmHi: 32.0, cmmMed: 27.0, cmmLo: 23.0, espPa: '40–150', pipe: 'Ø9.5 / Ø15.9', dim: '245×1400×800', flexBranches: 4 },
  { id: 'FXSQ125PAVE', series: 'FXSQ', model: 'FXSQ125PAVE', cls: 125, hp: 5.0, kw: 14.0, heatKw: 16.0, cmmHi: 36.0, cmmMed: 31.5, cmmLo: 26.0, espPa: '50–150', pipe: 'Ø9.5 / Ø15.9', dim: '245×1400×800', flexBranches: 4 },
  { id: 'FXSQ140PAVE', series: 'FXSQ', model: 'FXSQ140PAVE', cls: 140, hp: 5.5, kw: 16.0, heatKw: 18.0, cmmHi: 39.0, cmmMed: 34.0, cmmLo: 28.0, espPa: '50–150', pipe: 'Ø9.5 / Ø15.9', dim: '245×1550×800', flexBranches: 5 },

  // FXDQ-PDVE (Slim Low ESP Concealed Duct)
  { id: 'FXDQ20PDVE', series: 'FXDQ', model: 'FXDQ20PDVE', cls: 20, hp: 0.8, kw: 2.2, heatKw: 2.5, cmmHi: 8.0, cmmMed: 7.2, cmmLo: 6.4, espPa: '10–30', pipe: 'Ø6.4 / Ø12.7', dim: '200×700×620', flexBranches: 1 },
  { id: 'FXDQ25PDVE', series: 'FXDQ', model: 'FXDQ25PDVE', cls: 25, hp: 1.0, kw: 2.8, heatKw: 3.2, cmmHi: 8.0, cmmMed: 7.2, cmmLo: 6.4, espPa: '10–30', pipe: 'Ø6.4 / Ø12.7', dim: '200×700×620', flexBranches: 1 },
  { id: 'FXDQ32PDVE', series: 'FXDQ', model: 'FXDQ32PDVE', cls: 32, hp: 1.25, kw: 3.6, heatKw: 4.0, cmmHi: 8.0, cmmMed: 7.2, cmmLo: 6.4, espPa: '10–30', pipe: 'Ø6.4 / Ø12.7', dim: '200×700×620', flexBranches: 2 },
  { id: 'FXDQ40NDVE', series: 'FXDQ', model: 'FXDQ40NDVE', cls: 40, hp: 1.5, kw: 4.5, heatKw: 5.0, cmmHi: 10.5, cmmMed: 9.5, cmmLo: 8.5, espPa: '15–44', pipe: 'Ø6.4 / Ø12.7', dim: '200×700×620', flexBranches: 2 },
  { id: 'FXDQ50NDVE', series: 'FXDQ', model: 'FXDQ50NDVE', cls: 50, hp: 2.0, kw: 5.6, heatKw: 6.3, cmmHi: 12.5, cmmMed: 11.0, cmmLo: 10.0, espPa: '15–44', pipe: 'Ø6.4 / Ø12.7', dim: '200×900×620', flexBranches: 2 },
  { id: 'FXDQ63NDVE', series: 'FXDQ', model: 'FXDQ63NDVE', cls: 63, hp: 2.5, kw: 7.1, heatKw: 8.0, cmmHi: 16.5, cmmMed: 14.5, cmmLo: 13.0, espPa: '15–44', pipe: 'Ø9.5 / Ø15.9', dim: '200×1100×620', flexBranches: 3 },

  // FXMQ-PAVE (High ESP Concealed Duct)
  { id: 'FXMQ50PAVE', series: 'FXMQ', model: 'FXMQ50PAVE', cls: 50, hp: 2.0, kw: 5.6, heatKw: 6.3, cmmHi: 18.0, cmmMed: 16.5, cmmLo: 15.0, espPa: '30–160', pipe: 'Ø6.4 / Ø12.7', dim: '300×1000×700', flexBranches: 2 },
  { id: 'FXMQ63PAVE', series: 'FXMQ', model: 'FXMQ63PAVE', cls: 63, hp: 2.5, kw: 7.1, heatKw: 8.0, cmmHi: 19.5, cmmMed: 17.5, cmmLo: 16.0, espPa: '30–160', pipe: 'Ø9.5 / Ø15.9', dim: '300×1000×700', flexBranches: 3 },
  { id: 'FXMQ80PAVE', series: 'FXMQ', model: 'FXMQ80PAVE', cls: 80, hp: 3.0, kw: 9.0, heatKw: 10.0, cmmHi: 25.0, cmmMed: 22.5, cmmLo: 20.0, espPa: '50–200', pipe: 'Ø9.5 / Ø15.9', dim: '300×1000×700', flexBranches: 3 },
  { id: 'FXMQ100PAVE', series: 'FXMQ', model: 'FXMQ100PAVE', cls: 100, hp: 4.0, kw: 11.2, heatKw: 12.5, cmmHi: 32.0, cmmMed: 27.0, cmmLo: 23.0, espPa: '50–200', pipe: 'Ø9.5 / Ø15.9', dim: '300×1400×700', flexBranches: 4 },
  { id: 'FXMQ125PAVE', series: 'FXMQ', model: 'FXMQ125PAVE', cls: 125, hp: 5.0, kw: 14.0, heatKw: 16.0, cmmHi: 39.0, cmmMed: 33.0, cmmLo: 28.0, espPa: '50–200', pipe: 'Ø9.5 / Ø15.9', dim: '300×1400×700', flexBranches: 4 },
  { id: 'FXMQ140PAVE', series: 'FXMQ', model: 'FXMQ140PAVE', cls: 140, hp: 5.5, kw: 16.0, heatKw: 18.0, cmmHi: 46.0, cmmMed: 39.0, cmmLo: 32.0, espPa: '50–140', pipe: 'Ø9.5 / Ø15.9', dim: '300×1400×700', flexBranches: 5 },
  { id: 'FXMQ200MAVE', series: 'FXMQ', model: 'FXMQ200MAVE', cls: 200, hp: 8.0, kw: 22.4, heatKw: 25.0, cmmHi: 58.0, cmmMed: 50.0, cmmLo: 42.0, espPa: '100–250', pipe: 'Ø9.5 / Ø19.1', dim: '470×1380×1100', flexBranches: 6 },
  { id: 'FXMQ250MAVE', series: 'FXMQ', model: 'FXMQ250MAVE', cls: 250, hp: 10.0, kw: 28.0, heatKw: 31.5, cmmHi: 72.0, cmmMed: 62.0, cmmLo: 52.0, espPa: '100–250', pipe: 'Ø9.5 / Ø22.2', dim: '470×1380×1100', flexBranches: 8 },

  // FXFQ-AVM (Round Flow Cassette)
  { id: 'FXFQ25AVM', series: 'FXFQ', model: 'FXFQ25AVM', cls: 25, hp: 1.0, kw: 2.8, heatKw: 3.2, cmmHi: 13.0, cmmMed: 11.5, cmmLo: 10.0, espPa: 'Cassette', pipe: 'Ø6.4 / Ø12.7', dim: '246×840×840', flexBranches: 1 },
  { id: 'FXFQ32AVM', series: 'FXFQ', model: 'FXFQ32AVM', cls: 32, hp: 1.25, kw: 3.6, heatKw: 4.0, cmmHi: 13.5, cmmMed: 11.5, cmmLo: 10.0, espPa: 'Cassette', pipe: 'Ø6.4 / Ø12.7', dim: '246×840×840', flexBranches: 1 },
  { id: 'FXFQ40AVM', series: 'FXFQ', model: 'FXFQ40AVM', cls: 40, hp: 1.5, kw: 4.5, heatKw: 5.0, cmmHi: 15.0, cmmMed: 13.0, cmmLo: 11.0, espPa: 'Cassette', pipe: 'Ø6.4 / Ø12.7', dim: '246×840×840', flexBranches: 1 },
  { id: 'FXFQ50AVM', series: 'FXFQ', model: 'FXFQ50AVM', cls: 50, hp: 2.0, kw: 5.6, heatKw: 6.3, cmmHi: 17.5, cmmMed: 15.0, cmmLo: 12.5, espPa: 'Cassette', pipe: 'Ø6.4 / Ø12.7', dim: '246×840×840', flexBranches: 1 },
  { id: 'FXFQ63AVM', series: 'FXFQ', model: 'FXFQ63AVM', cls: 63, hp: 2.5, kw: 7.1, heatKw: 8.0, cmmHi: 21.0, cmmMed: 17.5, cmmLo: 13.5, espPa: 'Cassette', pipe: 'Ø9.5 / Ø15.9', dim: '246×840×840', flexBranches: 1 },
  { id: 'FXFQ80AVM', series: 'FXFQ', model: 'FXFQ80AVM', cls: 80, hp: 3.0, kw: 9.0, heatKw: 10.0, cmmHi: 24.5, cmmMed: 20.5, cmmLo: 16.0, espPa: 'Cassette', pipe: 'Ø9.5 / Ø15.9', dim: '246×840×840', flexBranches: 1 },
  { id: 'FXFQ100AVM', series: 'FXFQ', model: 'FXFQ100AVM', cls: 100, hp: 4.0, kw: 11.2, heatKw: 12.5, cmmHi: 32.0, cmmMed: 26.5, cmmLo: 20.0, espPa: 'Cassette', pipe: 'Ø9.5 / Ø15.9', dim: '288×840×840', flexBranches: 1 },
  { id: 'FXFQ125AVM', series: 'FXFQ', model: 'FXFQ125AVM', cls: 125, hp: 5.0, kw: 14.0, heatKw: 16.0, cmmHi: 33.0, cmmMed: 27.5, cmmLo: 21.5, espPa: 'Cassette', pipe: 'Ø9.5 / Ø15.9', dim: '288×840×840', flexBranches: 1 },
];

export function pickModelByCapacity(seriesId, targetKw) {
  const pool = DAIKIN_VRV_MODELS.filter((m) => m.series === seriesId);
  const target = Math.max(0.5, Number(targetKw) || 0);
  return pool.find((m) => m.kw >= target) || pool[pool.length - 1];
}

/**
 * Select Daikin VRV FCU and compute flexible duct & diffuser recommendations.
 */
export function calculateVrvSelection(input) {
  const seriesId = input.seriesId || 'FXSQ';
  const pool = DAIKIN_VRV_MODELS.filter((m) => m.series === seriesId);
  let unit = pool.find((m) => m.id === input.modelId);
  if (!unit) {
    unit = pickModelByCapacity(seriesId, input.targetKw || 5.6);
  }

  const fanSpeed = input.fanSpeed || 'hi'; // 'hi' | 'med' | 'lo'
  const cmm = fanSpeed === 'lo' ? unit.cmmLo : fanSpeed === 'med' ? unit.cmmMed : unit.cmmHi;
  const airflowLs = (cmm * 1000) / 60;
  const airflowM3h = cmm * 60;

  const branchCount = Math.max(1, Math.min(12, Number(input.branchCount) || unit.flexBranches));
  const branchLs = airflowLs / branchCount;
  const branchM3h = airflowM3h / branchCount;
  const flexLenM = Math.max(0.5, Math.min(8, Number(input.flexLenM) || 2.5));
  const maxFlexVelMs = Math.max(2.0, Math.min(6.0, Number(input.maxFlexVelMs) || 3.8));

  // Flexible duct sizing (aluminum flex roughness = 0.90 mm)
  const qBranchM3s = branchLs / 1000;
  const requiredDMm = Math.sqrt((4 * qBranchM3s) / (Math.PI * maxFlexVelMs)) * 1000;
  const flexDiaMm = STANDARD_FLEX_MM.find((d) => d >= requiredDMm * 0.96) || STANDARD_FLEX_MM[STANDARD_FLEX_MM.length - 1];
  const flexMetrics = calcRoundDuctMetrics(branchM3h, flexDiaMm, 0.90);
  const flexPressureDropPa = flexMetrics.frictionPaPerM * flexLenM;

  // Diffuser sizing per branch
  const diffDef = VRV_DIFFUSER_TYPES.find((d) => d.id === input.diffuserType) || VRV_DIFFUSER_TYPES[0];
  const neckAreaM2 = qBranchM3s / diffDef.faceVelMs;
  let diffuserSizeText = '';
  let diffuserOuterText = '';
  if (diffDef.kind === 'slot') {
    const slots = branchLs <= 60 ? 1 : branchLs <= 110 ? 2 : 3;
    const slotW = slots * 25; // mm active slot width ~25mm/slot
    const lenMm = Math.max(600, Math.ceil((neckAreaM2 / (slotW / 1000)) * 10) * 100);
    diffuserSizeText = `${slots} khe × ${lenMm} mm`;
    diffuserOuterText = `Mặt dài ${lenMm + 60} mm`;
  } else {
    const neckSideMm = Math.max(150, Math.ceil((Math.sqrt(neckAreaM2) * 1000) / 50) * 50);
    const outerSideMm = neckSideMm + 150;
    diffuserSizeText = `${neckSideMm}×${neckSideMm} mm`;
    diffuserOuterText = `Mặt ${outerSideMm}×${outerSideMm} mm`;
  }

  let velStatus = 'ok';
  let velLabel = 'Êm / Tối ưu';
  if (flexMetrics.velocityMs > 4.5) {
    velStatus = 'warn';
    velLabel = 'Hơi cao — dễ ồn';
  }
  if (flexMetrics.velocityMs > 5.5) {
    velStatus = 'error';
    velLabel = 'Ồn — tăng nhánh/ống';
  }

  return {
    unit,
    seriesList: pool,
    fanSpeed,
    cmm,
    airflowLs,
    airflowM3h,
    btuh: unit.kw * 3412.141633,
    branchCount,
    branchLs,
    branchM3h,
    flexDiaMm,
    flexLenM,
    totalFlexM: flexLenM * branchCount,
    flexVelMs: flexMetrics.velocityMs,
    flexFrictionPaM: flexMetrics.frictionPaPerM,
    flexPressureDropPa,
    velStatus,
    velLabel,
    diffuser: {
      ...diffDef,
      sizeText: diffuserSizeText,
      outerText: diffuserOuterText,
    },
  };
}
