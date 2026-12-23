/**
 * HVAC Duct Sizing & Friction Loss Engine (ASHRAE Fundamentals Chapter 21)
 * Exact Darcy-Weisbach + Colebrook-White iteration + Huebscher equivalent diameter.
 */

export const AIR_DENSITY_DEFAULT = 1.2; // kg/m3 at 20°C sea level
export const AIR_DYNAMIC_VISCOSITY = 1.81e-5; // Pa·s at 20°C

export const DUCT_MATERIALS = [
  { id: 'galvanized', label: 'Tôn mạ kẽm (GI)', roughnessMm: 0.09 },
  { id: 'spiral', label: 'Ống tròn xoắn', roughnessMm: 0.12 },
  { id: 'stainless', label: 'Inox nhẵn', roughnessMm: 0.06 },
  { id: 'aluminum', label: 'Nhôm mềm (Flex)', roughnessMm: 0.90 },
  { id: 'concrete', label: 'Bê tông / xây gạch', roughnessMm: 2.50 },
];

export const DUCT_SYSTEM_TARGETS = {
  mainSupply: { label: 'Ống gió cấp chính', frictionPaM: 1.0, maxVelMs: 8.0, minVelMs: 4.0 },
  branchSupply: { label: 'Ống nhánh cấp', frictionPaM: 0.8, maxVelMs: 5.0, minVelMs: 2.5 },
  returnMain: { label: 'Ống gió hồi chính', frictionPaM: 0.8, maxVelMs: 6.5, minVelMs: 3.0 },
  exhaustMain: { label: 'Ống hút thải / WC', frictionPaM: 1.0, maxVelMs: 7.5, minVelMs: 3.5 },
  freshAir: { label: 'Ống gió tươi', frictionPaM: 0.9, maxVelMs: 6.0, minVelMs: 3.0 },
  smoke: { label: 'Hút khói PCCC', frictionPaM: 1.8, maxVelMs: 14.0, minVelMs: 6.0 },
};

// Standard galvanized spiral/round diameters (mm) available in Vietnam
export const STANDARD_ROUND_MM = [
  100, 125, 150, 160, 200, 225, 250, 280, 300, 315, 355, 400, 450, 500, 560, 600, 630, 710, 800, 900, 1000, 1120, 1250, 1400, 1600,
];

// Standard rectangular step (mm)
export const RECT_STEP_MM = 50;

/**
 * Solve Darcy friction factor f via Colebrook-White (fixed-point iteration, converges in < 8 steps).
 */
export function colebrookFrictionFactor(reynolds, relRoughness) {
  if (reynolds <= 0) return 0;
  if (reynolds < 2300) return 64 / reynolds; // Laminar

  // Swamee-Jain initial guess
  let f = 0.25 / Math.pow(Math.log10(relRoughness / 3.7 + 5.74 / Math.pow(reynolds, 0.9)), 2);
  for (let i = 0; i < 12; i++) {
    const invSqrtF = -2 * Math.log10(relRoughness / 3.7 + 2.51 / (reynolds * Math.sqrt(f)));
    const nextF = 1 / (invSqrtF * invSqrtF);
    if (Math.abs(nextF - f) < 1e-7) {
      f = nextF;
      break;
    }
    f = nextF;
  }
  return f;
}

/**
 * Huebscher equivalent circular diameter (mm) for rectangular duct W x H (mm).
 * De = 1.30 * (W * H)^0.625 / (W + H)^0.25
 */
export function equivalentDiameterMm(widthMm, heightMm) {
  const a = Math.max(1, widthMm);
  const b = Math.max(1, heightMm);
  return 1.30 * Math.pow(a * b, 0.625) / Math.pow(a + b, 0.25);
}

/**
 * Compute duct airflow metrics for a given circular diameter (mm).
 */
export function calcRoundDuctMetrics(airflowM3h, diameterMm, roughnessMm = 0.09, rho = AIR_DENSITY_DEFAULT) {
  const qM3s = Math.max(0, airflowM3h) / 3600;
  const dM = Math.max(0.02, diameterMm / 1000);
  const areaM2 = Math.PI * dM * dM / 4;
  const velocityMs = qM3s / areaM2;
  const re = (rho * velocityMs * dM) / AIR_DYNAMIC_VISCOSITY;
  const relRough = (roughnessMm / 1000) / dM;
  const f = colebrookFrictionFactor(re, relRough);
  const dynamicPressurePa = 0.5 * rho * velocityMs * velocityMs;
  const frictionPaPerM = (f / dM) * dynamicPressurePa;
  const perimeterM = Math.PI * dM;

  return {
    shape: 'round',
    diameterMm,
    equivalentDiameterMm: diameterMm,
    areaM2,
    velocityMs,
    reynolds: re,
    frictionFactor: f,
    dynamicPressurePa,
    frictionPaPerM,
    aspectRatio: 1.0,
    perimeterM,
    ...estimateSheetMetal(perimeterM, 'round', diameterMm),
  };
}

/**
 * Compute duct airflow metrics for a rectangular duct W x H (mm).
 */
export function calcRectDuctMetrics(airflowM3h, widthMm, heightMm, roughnessMm = 0.09, rho = AIR_DENSITY_DEFAULT) {
  const qM3s = Math.max(0, airflowM3h) / 3600;
  const wM = Math.max(0.05, widthMm / 1000);
  const hM = Math.max(0.05, heightMm / 1000);
  const areaM2 = wM * hM;
  const velocityMs = qM3s / areaM2;
  const deMm = equivalentDiameterMm(widthMm, heightMm);
  const deM = deMm / 1000;
  const re = (rho * velocityMs * deM) / AIR_DYNAMIC_VISCOSITY;
  const relRough = (roughnessMm / 1000) / deM;
  const f = colebrookFrictionFactor(re, relRough);
  const dynamicPressurePa = 0.5 * rho * velocityMs * velocityMs;
  const frictionPaPerM = (f / deM) * dynamicPressurePa;
  const aspectRatio = Math.max(widthMm, heightMm) / Math.min(widthMm, heightMm);
  const perimeterM = 2 * (wM + hM);

  return {
    shape: 'rect',
    widthMm,
    heightMm,
    equivalentDiameterMm: deMm,
    areaM2,
    velocityMs,
    reynolds: re,
    frictionFactor: f,
    dynamicPressurePa,
    frictionPaPerM,
    aspectRatio,
    perimeterM,
    ...estimateSheetMetal(perimeterM, 'rect', Math.max(widthMm, heightMm)),
  };
}

/**
 * Standard galvanized sheet metal thickness (TCVN 5687 / SMACNA) & weight per meter (kg/m).
 * Steel density ~ 7850 kg/m3.
 */
export function estimateSheetMetal(perimeterM, shape, maxSideMm) {
  let thicknessMm = 0.58;
  if (shape === 'round') {
    if (maxSideMm <= 315) thicknessMm = 0.58;
    else if (maxSideMm <= 630) thicknessMm = 0.75;
    else if (maxSideMm <= 1000) thicknessMm = 0.95;
    else thicknessMm = 1.15;
  } else {
    if (maxSideMm <= 450) thicknessMm = 0.58;
    else if (maxSideMm <= 750) thicknessMm = 0.75;
    else if (maxSideMm <= 1250) thicknessMm = 0.95;
    else thicknessMm = 1.15;
  }
  const sheetAreaM2PerM = perimeterM;
  const weightKgPerM = sheetAreaM2PerM * (thicknessMm / 1000) * 7850 * 1.15; // +15% seam/flange waste
  return { thicknessMm, sheetAreaM2PerM, weightKgPerM };
}

/**
 * Find exact circular diameter (mm) giving target friction rate (Pa/m) using bisection.
 */
export function solveDiameterForFriction(airflowM3h, targetFrictionPaM, roughnessMm = 0.09, rho = AIR_DENSITY_DEFAULT) {
  if (airflowM3h <= 0 || targetFrictionPaM <= 0) return 100;
  let lo = 50;
  let hi = 3000;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const m = calcRoundDuctMetrics(airflowM3h, mid, roughnessMm, rho);
    if (m.frictionPaPerM > targetFrictionPaM) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Solve diameter for target velocity (m/s).
 */
export function solveDiameterForVelocity(airflowM3h, targetVelMs) {
  if (airflowM3h <= 0 || targetVelMs <= 0) return 100;
  const qM3s = airflowM3h / 3600;
  return Math.sqrt((4 * qM3s) / (Math.PI * targetVelMs)) * 1000;
}

/**
 * Compute optimal rectangular duct W x H (mm) matching equivalent diameter De and optional max height constraint.
 */
export function rectFromEquivalentDiameter(deMm, maxHeightMm = 0) {
  const de = Math.max(80, deMm);
  const roundTo50 = (v) => Math.max(100, Math.round(v / RECT_STEP_MM) * RECT_STEP_MM);

  if (maxHeightMm > 0) {
    const h = Math.max(100, Math.floor(maxHeightMm / RECT_STEP_MM) * RECT_STEP_MM);
    // Solve for W such that equivalentDiameterMm(W, h) >= de
    let lo = 100;
    let hi = 4000;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (equivalentDiameterMm(mid, h) < de) lo = mid;
      else hi = mid;
    }
    const w = Math.max(100, Math.ceil(hi / RECT_STEP_MM) * RECT_STEP_MM);
    return { widthMm: w, heightMm: h };
  }

  // Default near-optimal aspect ratio ~1.5:1 (or square for very small ducts)
  const targetRatio = de < 220 ? 1.0 : 1.5;
  // Exact inverse approximation: De = 1.3 * r^0.625 / (r+1)^0.25 * H
  const factor = 1.30 * Math.pow(targetRatio, 0.625) / Math.pow(targetRatio + 1, 0.25);
  const h = roundTo50(de / factor);
  let w = roundTo50(h * targetRatio);
  // Ensure actual De >= 97% of target
  if (equivalentDiameterMm(w, h) < de * 0.97) {
    w += RECT_STEP_MM;
  }
  return { widthMm: w, heightMm: h };
}

/**
 * High-level duct sizer returning exact + standard options + alternatives + engineering status.
 */
export function sizeDuct(input) {
  const airflowM3h = Math.max(10, Number(input.airflowM3h) || 500);
  const method = input.method || 'friction'; // 'friction' | 'velocity'
  const material = DUCT_MATERIALS.find((m) => m.id === input.materialId) || DUCT_MATERIALS[0];
  const systemKey = input.systemType || 'mainSupply';
  const sysTarget = DUCT_SYSTEM_TARGETS[systemKey] || DUCT_SYSTEM_TARGETS.mainSupply;
  const targetFriction = Math.max(0.1, Number(input.targetFrictionPaM) || sysTarget.frictionPaM);
  const targetVelocity = Math.max(0.5, Number(input.targetVelocityMs) || sysTarget.maxVelMs);
  const maxHeightMm = Math.max(0, Number(input.maxHeightMm) || 0);
  const ductLengthM = Math.max(0, Number(input.ductLengthM) || 0);

  const exactDeMm = method === 'velocity'
    ? solveDiameterForVelocity(airflowM3h, targetVelocity)
    : solveDiameterForFriction(airflowM3h, targetFriction, material.roughnessMm);

  // Pick nearest standard round duct >= exactDeMm * 0.97
  const stdRoundMm = STANDARD_ROUND_MM.find((d) => d >= exactDeMm * 0.97) || STANDARD_ROUND_MM[STANDARD_ROUND_MM.length - 1];
  const roundResult = calcRoundDuctMetrics(airflowM3h, stdRoundMm, material.roughnessMm);

  // Rectangular recommendation
  const rectDim = rectFromEquivalentDiameter(exactDeMm, maxHeightMm);
  const rectResult = calcRectDuctMetrics(airflowM3h, rectDim.widthMm, rectDim.heightMm, material.roughnessMm);

  // Build 4 alternative standard rectangular sizes with equivalent diameter close to exactDeMm
  const altHeights = [150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000]
    .filter((h) => maxHeightMm === 0 || h <= maxHeightMm);
  const alternatives = [];
  const seen = new Set();
  for (const h of altHeights) {
    const dim = rectFromEquivalentDiameter(exactDeMm, h);
    const key = `${dim.widthMm}x${dim.heightMm}`;
    if (seen.has(key)) continue;
    const ar = Math.max(dim.widthMm, dim.heightMm) / Math.min(dim.widthMm, dim.heightMm);
    if (ar > 4.5 || ar < 0.9) continue;
    seen.add(key);
    const m = calcRectDuctMetrics(airflowM3h, dim.widthMm, dim.heightMm, material.roughnessMm);
    alternatives.push(m);
  }

  // Status evaluation for active shape
  const activeResult = input.shape === 'round' ? roundResult : rectResult;
  const status = evaluateDuctStatus(activeResult, sysTarget);

  // Standard 1180mm duct splitting estimate (consistent with Revit CAD_TO_REVIT workflow!)
  const sectionCount1180 = ductLengthM > 0 ? Math.ceil((ductLengthM * 1000) / 1180) : 0;

  return {
    airflowM3h,
    exactDeMm,
    material,
    sysTarget,
    round: roundResult,
    rect: rectResult,
    active: activeResult,
    alternatives: alternatives.slice(0, 6),
    status,
    totalPressureDropPa: activeResult.frictionPaPerM * ductLengthM,
    totalSheetAreaM2: activeResult.sheetAreaM2PerM * ductLengthM,
    totalWeightKg: activeResult.weightKgPerM * ductLengthM,
    sectionCount1180,
  };
}

export function evaluateDuctStatus(metrics, sysTarget) {
  const issues = [];
  let level = 'ok'; // 'ok' | 'warn' | 'error'

  if (metrics.velocityMs > sysTarget.maxVelMs * 1.15) {
    level = 'error';
    issues.push(`Vận tốc ${metrics.velocityMs.toFixed(1)} m/s vượt xa ngưỡng ${sysTarget.maxVelMs} m/s (nguy cơ ồn lớn)`);
  } else if (metrics.velocityMs > sysTarget.maxVelMs) {
    if (level !== 'error') level = 'warn';
    issues.push(`Vận tốc hơi cao so với khuyến nghị (≤ ${sysTarget.maxVelMs} m/s)`);
  } else if (metrics.velocityMs < sysTarget.minVelMs * 0.7) {
    if (level !== 'error') level = 'warn';
    issues.push(`Vận tốc thấp (< ${sysTarget.minVelMs} m/s), tiết diện có thể bị dư thừa`);
  }

  if (metrics.shape === 'rect') {
    if (metrics.aspectRatio > 4.0) {
      level = 'error';
      issues.push(`Tỷ lệ cạnh ${metrics.aspectRatio.toFixed(1)}:1 > 4:1 (tổn thất cao, khó gia công)`);
    } else if (metrics.aspectRatio > 3.0) {
      if (level !== 'error') level = 'warn';
      issues.push(`Tỷ lệ cạnh ${metrics.aspectRatio.toFixed(1)}:1 hơi dẹt (tốt nhất ≤ 3:1)`);
    }
  }

  if (metrics.frictionPaPerM > 1.5 && sysTarget.frictionPaM < 1.5) {
    if (level !== 'error') level = 'warn';
    issues.push(`Tổn thất ma sát ${metrics.frictionPaPerM.toFixed(2)} Pa/m cao hơn mức chuẩn (0.8–1.2 Pa/m)`);
  }

  return {
    level,
    headline: level === 'ok' ? 'Đạt tiêu chuẩn' : level === 'warn' ? 'Cần lưu ý' : 'Vượt giới hạn',
    issues: issues.length ? issues : ['Vận tốc, ma sát và tỷ lệ cạnh nằm trong dải tối ưu ASHRAE / TCVN.'],
  };
}
