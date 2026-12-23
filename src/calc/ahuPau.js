/**
 * AHU / PAU (OAU) / PAU -> AHU Psychrometric Process Engine
 * Reference: ASHRAE Fundamentals Ch. 1 (Moist Air Properties & Coil Processes)
 *
 * Units internally:
 *   Temperatures: °C
 *   Humidity ratio W: kg water / kg dry air (displayed g/kg)
 *   Enthalpy h: kJ / kg dry air
 *   Airflow: m³/h (converted via L/s = m³/h / 3.6)
 *   Cooling / Heating loads: kW
 *   Condensate / Humidification: kg/h
 */
import { calculateAirProperties, humidityRatioFromPw, satVaporPressurePa } from './psychrometrics.js';

export const AHU_PAU_PRESETS = [
  {
    id: 'summer_ahu',
    label: 'Hè · AHU hòa trộn',
    systemMode: 'ahu',
    season: 'cooling',
    oaDbC: 34,
    oaRh: 60,
    raDbC: 25,
    raRh: 50,
    freshFlowM3h: 8400,
    supplyFlowM3h: 33000,
    roomSensibleKw: 110.5,
    roomLatentKw: 3.5,
    pauTargetDbC: 14,
    pauTargetMode: 'rh90', // 'rh90' | 'roomW'
    waterDeltaTC: 5,
    pressureKpa: 101.325,
  },
  {
    id: 'summer_pau_ahu',
    label: 'Hè · PAU → AHU',
    systemMode: 'pau_ahu',
    season: 'cooling',
    oaDbC: 35,
    oaRh: 65,
    raDbC: 23,
    raRh: 50,
    freshFlowM3h: 10000,
    supplyFlowM3h: 30000,
    roomSensibleKw: 90.4,
    roomLatentKw: 0,
    pauTargetDbC: 14,
    pauTargetMode: 'rh90',
    waterDeltaTC: 5,
    pressureKpa: 101.325,
  },
  {
    id: 'summer_pau',
    label: 'Hè · PAU 100% OA',
    systemMode: 'pau',
    season: 'cooling',
    oaDbC: 35,
    oaRh: 65,
    raDbC: 24,
    raRh: 50,
    freshFlowM3h: 10000,
    supplyFlowM3h: 10000,
    roomSensibleKw: 0,
    roomLatentKw: 0,
    pauTargetDbC: 14,
    pauTargetMode: 'rh90',
    waterDeltaTC: 5,
    pressureKpa: 101.325,
  },
  {
    id: 'winter_pau_ahu',
    label: 'Đông · Sưởi & tạo ẩm',
    systemMode: 'pau_ahu',
    season: 'heating',
    oaDbC: 10,
    oaRh: 80,
    raDbC: 23,
    raRh: 50,
    freshFlowM3h: 10000,
    supplyFlowM3h: 30000,
    roomSensibleKw: 20.2,
    roomLatentKw: 0,
    pauTargetDbC: 14,
    pauTargetMode: 'roomW',
    waterDeltaTC: 5,
    pressureKpa: 101.325,
  },
];

function stateFromDbAndW(dbC, targetWKgKg, pressureKpa) {
  const pPa = pressureKpa * 1000;
  const pws = satVaporPressurePa(dbC);
  const wsMax = humidityRatioFromPw(pws, pPa);
  const wClamped = Math.max(0.0001, Math.min(wsMax, targetWKgKg));
  const pw = (wClamped * pPa) / (0.621945 + wClamped);
  const rh = Math.min(100, Math.max(1, (pw / pws) * 100));
  return calculateAirProperties({ mode: 'rh', dbC, rh, pressureKpa });
}

function mixStates(s1, mDot1, s2, mDot2, pressureKpa) {
  const mTotal = Math.max(1e-6, mDot1 + mDot2);
  const hMix = (mDot1 * s1.enthalpyKjKg + mDot2 * s2.enthalpyKjKg) / mTotal;
  const wMix = (mDot1 * s1.wKgKg + mDot2 * s2.wKgKg) / mTotal;
  // Invert h = 1.006 * t + W * (2501 + 1.86 * t) -> t = (h - 2501*W) / (1.006 + 1.86*W)
  const tMix = (hMix - 2501 * wMix) / (1.006 + 1.86 * wMix);
  return stateFromDbAndW(tMix, wMix, pressureKpa);
}

/**
 * Full AHU / PAU psychrometric cycle computation.
 */
export function calculateAhuPau(input) {
  const systemMode = input.systemMode || 'pau_ahu'; // 'ahu' | 'pau' | 'pau_ahu'
  const season = input.season === 'heating' ? 'heating' : 'cooling';
  const pressureKpa = Math.max(70, Math.min(108, Number(input.pressureKpa) || 101.325));
  const waterDeltaTC = Math.max(2, Math.min(15, Number(input.waterDeltaTC) || 5));

  const oaDbC = Number(input.oaDbC ?? 35);
  const oaRh = Math.min(100, Math.max(5, Number(input.oaRh ?? 65)));
  const raDbC = Number(input.raDbC ?? 24);
  const raRh = Math.min(100, Math.max(5, Number(input.raRh ?? 50)));

  const freshFlowM3h = Math.max(100, Number(input.freshFlowM3h) || 10000);
  const supplyFlowM3h = systemMode === 'pau'
    ? freshFlowM3h
    : Math.max(freshFlowM3h, Number(input.supplyFlowM3h) || 30000);
  const returnFlowM3h = Math.max(0, supplyFlowM3h - freshFlowM3h);
  const oaRatioPct = (freshFlowM3h / supplyFlowM3h) * 100;

  const roomSensibleKw = Math.max(0, Number(input.roomSensibleKw) || 0);
  const roomLatentKw = Math.max(0, Number(input.roomLatentKw) || 0);
  const pauTargetDbC = Number(input.pauTargetDbC ?? 14);
  const pauTargetMode = input.pauTargetMode === 'roomW' ? 'roomW' : 'rh90';

  // Primary states
  const OA = calculateAirProperties({ mode: 'rh', dbC: oaDbC, rh: oaRh, pressureKpa });
  const RA = calculateAirProperties({ mode: 'rh', dbC: raDbC, rh: raRh, pressureKpa });

  // Dry air mass flows (kg da / s)
  const mDotOA = (freshFlowM3h / 3600) / OA.specificVolM3Kg;
  const mDotSA = (supplyFlowM3h / 3600) / RA.specificVolM3Kg;
  const mDotRA = Math.max(0, mDotSA - mDotOA);

  // Supply air SA required to offset room load
  // Cooling: SA is cooler & drier than RA; Heating: SA is warmer than RA
  const deltaTRoom = (roomSensibleKw / (mDotSA * 1.006));
  const deltaWRoom = (roomLatentKw / (mDotSA * 2501));
  const saDbC = season === 'heating' ? RA.dbC + deltaTRoom : RA.dbC - deltaTRoom;
  const saW = season === 'heating' ? RA.wKgKg + deltaWRoom : Math.max(0.001, RA.wKgKg - deltaWRoom);
  const SA = stateFromDbAndW(saDbC, saW, pressureKpa);

  const states = [];
  const equipment = [];
  const segments = []; // For SVG process lines: [{from, to, color, dashed, label}]

  let totalLoadKw = 0;
  let totalCondensateKgH = 0;
  let totalHumidifyKgH = 0;
  let finalSupplyState = SA;

  // Water flow conversion: Q_water (L/min) = P_kW * 60 / (4.192 * dT)
  const waterLpmOf = (kw) => (Math.abs(kw) * 60) / (4.192 * waterDeltaTC);

  if (systemMode === 'pau') {
    const osaW = pauTargetMode === 'roomW'
      ? RA.wKgKg
      : humidityRatioFromPw(0.90 * satVaporPressurePa(pauTargetDbC), pressureKpa * 1000);
    const OSA = stateFromDbAndW(pauTargetDbC, osaW, pressureKpa);
    finalSupplyState = OSA;

    if (season === 'heating' && OSA.wKgKg > OA.wKgKg + 0.0001) {
      // Preheat sensible (OA -> H at constant W), then humidify (H -> OSA at target DB)
      const H = stateFromDbAndW(pauTargetDbC, OA.wKgKg, pressureKpa);
      const qHeatKw = Math.max(0, mDotOA * (H.enthalpyKjKg - OA.enthalpyKjKg));
      const humKgH = Math.max(0, mDotOA * (OSA.wKgKg - H.wKgKg) * 3600);
      totalLoadKw = qHeatKw;
      totalHumidifyKgH = humKgH;
      states.push(
        { code: 'OA', name: 'Gió ngoài trời', flowM3h: freshFlowM3h, s: OA, color: '#d97706' },
        { code: 'H', name: 'Sau dàn sưởi', flowM3h: freshFlowM3h, s: H, color: '#c2410c' },
        { code: 'OSA', name: 'Cấp ra PAU', flowM3h: freshFlowM3h, s: OSA, color: '#0f766e' },
      );
      segments.push(
        { from: OA, to: H, color: '#c2410c', dashed: false },
        { from: H, to: OSA, color: '#0f766e', dashed: false },
      );
      equipment.push({
        name: 'PAU / OAU',
        flowM3h: freshFlowM3h,
        loadKw: qHeatKw,
        moistureKgH: humKgH,
        moistureType: 'hum',
        waterLpm: waterLpmOf(qHeatKw),
      });
    } else {
      const qCoilKw = mDotOA * Math.abs(OA.enthalpyKjKg - OSA.enthalpyKjKg);
      const condKgH = Math.max(0, mDotOA * (OA.wKgKg - OSA.wKgKg) * 3600);
      totalLoadKw = qCoilKw;
      totalCondensateKgH = condKgH;
      states.push(
        { code: 'OA', name: 'Gió ngoài trời', flowM3h: freshFlowM3h, s: OA, color: '#d97706' },
        { code: 'OSA', name: 'Cấp ra PAU', flowM3h: freshFlowM3h, s: OSA, color: '#0f766e' },
      );
      segments.push({ from: OA, to: OSA, color: season === 'heating' ? '#c2410c' : '#0f766e', dashed: false });
      equipment.push({
        name: 'PAU / OAU',
        flowM3h: freshFlowM3h,
        loadKw: qCoilKw,
        moistureKgH: condKgH,
        moistureType: 'cond',
        waterLpm: waterLpmOf(qCoilKw),
      });
    }
  } else if (systemMode === 'ahu') {
    const MA = mixStates(OA, mDotOA, RA, mDotRA, pressureKpa);
    const qAhuKw = mDotSA * Math.abs(MA.enthalpyKjKg - SA.enthalpyKjKg);
    const condKgH = season === 'cooling' ? Math.max(0, mDotSA * (MA.wKgKg - SA.wKgKg) * 3600) : 0;
    const humKgH = season === 'heating' ? Math.max(0, mDotSA * (SA.wKgKg - MA.wKgKg) * 3600) : 0;
    totalLoadKw = qAhuKw;
    totalCondensateKgH = condKgH;
    totalHumidifyKgH = humKgH;

    states.push(
      { code: 'OA', name: 'Gió ngoài trời', flowM3h: freshFlowM3h, s: OA, color: '#d97706' },
      { code: 'RA', name: 'Gió hồi phòng', flowM3h: returnFlowM3h, s: RA, color: '#6366f1' },
      { code: 'MA', name: 'Gió hòa trộn', flowM3h: supplyFlowM3h, s: MA, color: '#475569' },
      { code: 'SA', name: 'Gió cấp AHU', flowM3h: supplyFlowM3h, s: SA, color: '#0d6e8a' },
    );
    segments.push(
      { from: OA, to: MA, color: '#64748b', dashed: true },
      { from: RA, to: MA, color: '#64748b', dashed: true },
      { from: MA, to: SA, color: season === 'heating' ? '#c2410c' : '#0d6e8a', dashed: false },
    );
    equipment.push({
      name: 'AHU',
      flowM3h: supplyFlowM3h,
      loadKw: qAhuKw,
      moistureKgH: season === 'heating' ? humKgH : condKgH,
      moistureType: season === 'heating' ? 'hum' : 'cond',
      waterLpm: waterLpmOf(qAhuKw),
    });
  } else {
    // PAU -> AHU combined cascade
    const osaW = pauTargetMode === 'roomW'
      ? RA.wKgKg
      : humidityRatioFromPw(0.90 * satVaporPressurePa(pauTargetDbC), pressureKpa * 1000);
    const OSA = stateFromDbAndW(pauTargetDbC, osaW, pressureKpa);
    const MA = mixStates(OSA, mDotOA, RA, mDotRA, pressureKpa);

    if (season === 'heating' && OSA.wKgKg > OA.wKgKg + 0.0001) {
      const H = stateFromDbAndW(pauTargetDbC, OA.wKgKg, pressureKpa);
      const qPauKw = Math.max(0, mDotOA * (H.enthalpyKjKg - OA.enthalpyKjKg));
      const humPauKgH = Math.max(0, mDotOA * (OSA.wKgKg - H.wKgKg) * 3600);
      const qAhuKw = Math.max(0, mDotSA * (SA.enthalpyKjKg - MA.enthalpyKjKg));
      const humAhuKgH = Math.max(0, mDotSA * (SA.wKgKg - MA.wKgKg) * 3600);

      totalLoadKw = qPauKw + qAhuKw;
      totalHumidifyKgH = humPauKgH + humAhuKgH;

      states.push(
        { code: 'OA', name: 'Gió ngoài trời', flowM3h: freshFlowM3h, s: OA, color: '#d97706' },
        { code: 'H', name: 'Sau dàn sưởi', flowM3h: freshFlowM3h, s: H, color: '#c2410c' },
        { code: 'OSA', name: 'Ra PAU / OAU', flowM3h: freshFlowM3h, s: OSA, color: '#0f766e' },
        { code: 'RA', name: 'Gió hồi phòng', flowM3h: returnFlowM3h, s: RA, color: '#6366f1' },
        { code: 'MA', name: 'Gió hòa trộn', flowM3h: supplyFlowM3h, s: MA, color: '#475569' },
        { code: 'SA', name: 'Gió cấp AHU', flowM3h: supplyFlowM3h, s: SA, color: '#0d6e8a' },
      );
      segments.push(
        { from: OA, to: H, color: '#c2410c', dashed: false },
        { from: H, to: OSA, color: '#0f766e', dashed: false },
        { from: OSA, to: MA, color: '#64748b', dashed: true },
        { from: RA, to: MA, color: '#64748b', dashed: true },
        { from: MA, to: SA, color: '#c2410c', dashed: false },
      );
      equipment.push(
        { name: 'PAU / OAU', flowM3h: freshFlowM3h, loadKw: qPauKw, moistureKgH: humPauKgH, moistureType: 'hum', waterLpm: waterLpmOf(qPauKw) },
        { name: 'AHU', flowM3h: supplyFlowM3h, loadKw: qAhuKw, moistureKgH: humAhuKgH, moistureType: 'hum', waterLpm: waterLpmOf(qAhuKw) },
      );
    } else {
      const qPauKw = mDotOA * Math.abs(OA.enthalpyKjKg - OSA.enthalpyKjKg);
      const condPauKgH = Math.max(0, mDotOA * (OA.wKgKg - OSA.wKgKg) * 3600);
      const qAhuKw = mDotSA * Math.abs(MA.enthalpyKjKg - SA.enthalpyKjKg);
      const condAhuKgH = Math.max(0, mDotSA * (MA.wKgKg - SA.wKgKg) * 3600);

      totalLoadKw = qPauKw + qAhuKw;
      totalCondensateKgH = condPauKgH + condAhuKgH;

      states.push(
        { code: 'OA', name: 'Gió ngoài trời', flowM3h: freshFlowM3h, s: OA, color: '#d97706' },
        { code: 'OSA', name: 'Ra PAU / OAU', flowM3h: freshFlowM3h, s: OSA, color: '#0f766e' },
        { code: 'RA', name: 'Gió hồi phòng', flowM3h: returnFlowM3h, s: RA, color: '#6366f1' },
        { code: 'MA', name: 'Gió hòa trộn', flowM3h: supplyFlowM3h, s: MA, color: '#475569' },
        { code: 'SA', name: 'Gió cấp AHU', flowM3h: supplyFlowM3h, s: SA, color: '#0d6e8a' },
      );
      segments.push(
        { from: OA, to: OSA, color: '#0f766e', dashed: false },
        { from: OSA, to: MA, color: '#64748b', dashed: true },
        { from: RA, to: MA, color: '#64748b', dashed: true },
        { from: MA, to: SA, color: '#0d6e8a', dashed: false },
      );
      equipment.push(
        { name: 'PAU / OAU', flowM3h: freshFlowM3h, loadKw: qPauKw, moistureKgH: condPauKgH, moistureType: 'cond', waterLpm: waterLpmOf(qPauKw) },
        { name: 'AHU', flowM3h: supplyFlowM3h, loadKw: qAhuKw, moistureKgH: condAhuKgH, moistureType: 'cond', waterLpm: waterLpmOf(qAhuKw) },
      );
    }
  }

  return {
    systemMode,
    season,
    pressureKpa,
    waterDeltaTC,
    freshFlowM3h,
    supplyFlowM3h,
    returnFlowM3h,
    oaRatioPct,
    totalLoadKw,
    totalLoadRt: totalLoadKw / 3.5168525,
    totalCondensateKgH,
    totalHumidifyKgH,
    finalSupplyState,
    equipment,
    states,
    segments,
  };
}
