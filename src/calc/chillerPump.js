/**
 * Chilled / Condenser Water Pump Sizing Engine (TDH, Power, Motor & NPSHa)
 * Closed loop Chiller system default static head = 0 mH2O.
 * Open loop (Cooling Tower / Condenser) includes static lift + atmospheric head for NPSHa check.
 */
import { G_ACCEL, WATER_RHO, flowLsFromCoolingKw } from './chillerPipe.js';
import { pickIecMotorKw } from './fanElectrical.js';

export const PUMP_LOOP_PRESETS = [
  {
    id: 'chw_primary',
    label: 'Bơm CHW sơ cấp (kín)',
    systemType: 'closed',
    pipeDropM: 6.0,
    evapDropM: 5.5,
    coilDropM: 0,
    valveDropM: 3.0,
    miscDropM: 2.0,
    staticHeadM: 0,
    safetyPct: 10,
  },
  {
    id: 'chw_secondary',
    label: 'Bơm CHW thứ cấp (kín)',
    systemType: 'closed',
    pipeDropM: 10.0,
    evapDropM: 0,
    coilDropM: 4.5,
    valveDropM: 4.0,
    miscDropM: 2.5,
    staticHeadM: 0,
    safetyPct: 10,
  },
  {
    id: 'chw_combined',
    label: 'Bơm CHW tổng hợp (kín)',
    systemType: 'closed',
    pipeDropM: 12.0,
    evapDropM: 5.5,
    coilDropM: 4.5,
    valveDropM: 4.0,
    miscDropM: 2.5,
    staticHeadM: 0,
    safetyPct: 10,
  },
  {
    id: 'cw_tower',
    label: 'Bơm giải nhiệt (tháp hở)',
    systemType: 'open',
    pipeDropM: 8.0,
    evapDropM: 5.0,
    coilDropM: 0,
    valveDropM: 2.0,
    miscDropM: 3.0,
    staticHeadM: 4.5,
    safetyPct: 10,
  },
];

export function calculatePumpSizing(input) {
  const mode = input.mode || 'flow'; // 'flow' | 'kw'
  const deltaTC = Math.max(2, Math.min(12, Number(input.deltaTC) || 5));
  const coolingKw = Math.max(1, Number(input.coolingKw) || 350);
  const flowLs = mode === 'kw'
    ? flowLsFromCoolingKw(coolingKw, deltaTC)
    : Math.max(0.1, Number(input.flowLs) || 12);

  const flowM3h = flowLs * 3.6;
  const flowGpm = (flowLs * 60) / 3.785411784;
  const systemType = input.systemType === 'open' ? 'open' : 'closed';

  const pipeDropM = Math.max(0, Number(input.pipeDropM) ?? 10);
  const evapDropM = Math.max(0, Number(input.evapDropM) ?? 5.5);
  const coilDropM = Math.max(0, Number(input.coilDropM) ?? 4.5);
  const valveDropM = Math.max(0, Number(input.valveDropM) ?? 4.0);
  const miscDropM = Math.max(0, Number(input.miscDropM) ?? 2.5);
  const staticHeadM = systemType === 'open' ? Math.max(0, Number(input.staticHeadM) ?? 4.5) : 0;
  const safetyPct = Math.max(0, Math.min(35, Number(input.safetyPct) ?? 10));

  const rawHeadM = pipeDropM + evapDropM + coilDropM + valveDropM + miscDropM + staticHeadM;
  const safetyHeadM = rawHeadM * (safetyPct / 100);
  const totalHeadM = rawHeadM + safetyHeadM;
  const totalHeadKpa = (totalHeadM * WATER_RHO * G_ACCEL) / 1000;
  const totalHeadBar = totalHeadKpa / 100;
  const totalHeadFt = totalHeadM * 3.280839895;

  const pumpEff = Math.max(0.35, Math.min(0.88, Number(input.pumpEff) || 0.72));
  const motorEff = Math.max(0.70, Math.min(0.96, Number(input.motorEff) || 0.90));

  // Hydraulic power: P_h = rho * g * Q * H
  const qM3s = flowLs / 1000;
  const hydraulicKw = (WATER_RHO * G_ACCEL * qM3s * totalHeadM) / 1000;
  const shaftKw = hydraulicKw / pumpEff;
  const motorInputKw = shaftKw / motorEff;
  const suggestedMotorKw = pickIecMotorKw(shaftKw * 1.15); // 15% non-overloading margin

  // Rough NPSHa check for open tower loop (Patm = 10.33 mH2O, Pv@32°C ≈ 0.48 mH2O)
  const waterTempC = Number(input.waterTempC ?? (systemType === 'open' ? 32 : 10));
  const pVapM = systemType === 'open' ? (waterTempC >= 30 ? 0.48 : 0.32) : 0.13;
  const suctionLiftM = Math.max(-5, Math.min(6, Number(input.suctionLiftM ?? (systemType === 'open' ? 1.5 : 0))));
  const suctionLossM = 0.8;
  const npshAvailableM = 10.33 - pVapM - suctionLiftM - suctionLossM;

  // Pump specific configuration suggestion
  const npshStatus = npshAvailableM < 3.5 ? 'warn' : 'ok';
  const npshNote = systemType === 'closed'
    ? 'Hệ kín có áp suất tĩnh bình giãn nở nên thường không lo xâm thực nếu xả khí tốt.'
    : npshAvailableM < 3.5
      ? `NPSHa ≈ ${npshAvailableM.toFixed(1)} m khá thấp — kiểm tra kỹ NPSHr catalog bơm & hạ thấp cao độ đặt bơm.`
      : `NPSHa ≈ ${npshAvailableM.toFixed(1)} mH₂O — đủ an toàn cho đa số bơm ly tâm (NPSHr thường 2.0–3.0 m).`;

  return {
    mode,
    coolingKw,
    flowLs,
    flowM3h,
    flowGpm,
    systemType,
    breakdown: {
      pipeDropM,
      evapDropM,
      coilDropM,
      valveDropM,
      miscDropM,
      staticHeadM,
      safetyHeadM,
    },
    rawHeadM,
    totalHeadM,
    totalHeadKpa,
    totalHeadBar,
    totalHeadFt,
    pumpEff,
    motorEff,
    hydraulicKw,
    shaftKw,
    motorInputKw,
    suggestedMotorKw,
    npshAvailableM,
    npshStatus,
    npshNote,
  };
}
