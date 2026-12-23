/**
 * Fan Electrical Power, Cable Sizing, Breaker & Starting Method Engine
 * Reference: IEC 60364 / TCVN 7447 / Cadivi Cu/XLPE/PVC 0.6/1kV typical ampacity (in air/tray, 30–35°C)
 */

export const IEC_MOTOR_KW = [
  0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3.0, 4.0, 5.5, 7.5,
  11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110,
];

export const STANDARD_BREAKERS_A = [
  6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400,
];

// Typical continuous ampacity (A) in cable tray / conduit at ~30-35°C (conservative derated)
export const CABLE_TABLE_CU_XLPE = [
  { mm2: 1.5, iz3p: 16, iz1p: 18, peMm2: 1.5 },
  { mm2: 2.5, iz3p: 22, iz1p: 25, peMm2: 2.5 },
  { mm2: 4.0, iz3p: 30, iz1p: 34, peMm2: 4.0 },
  { mm2: 6.0, iz3p: 38, iz1p: 44, peMm2: 6.0 },
  { mm2: 10, iz3p: 52, iz1p: 60, peMm2: 10 },
  { mm2: 16, iz3p: 70, iz1p: 80, peMm2: 16 },
  { mm2: 25, iz3p: 94, iz1p: 108, peMm2: 16 },
  { mm2: 35, iz3p: 116, iz1p: 132, peMm2: 16 },
  { mm2: 50, iz3p: 142, iz1p: 160, peMm2: 25 },
  { mm2: 70, iz3p: 180, iz1p: 205, peMm2: 35 },
  { mm2: 95, iz3p: 220, iz1p: 250, peMm2: 50 },
  { mm2: 120, iz3p: 255, iz1p: 290, peMm2: 70 },
  { mm2: 150, iz3p: 295, iz1p: 335, peMm2: 70 },
];

// Aluminum ampacity ~ 0.78× Copper, resistivity 0.029 vs 0.0178 Ω·mm²/m (at ~70°C)
const RHO_CU = 0.0215; // Ω·mm²/m at conductor operating temp ~70°C
const RHO_AL = 0.035;

export const STARTER_TYPES = [
  {
    id: 'dol',
    label: 'DOL (Trực tiếp)',
    short: 'DOL',
    startMultiplier: 6.5,
    torquePct: '150–250%',
    recRange: '≤ 5.5 kW',
    desc: 'Rẻ, đơn giản, momen lớn nhưng dòng khởi động rất cao (6–7× Iđm).',
  },
  {
    id: 'sd',
    label: 'Sao – Tam giác (Y-Δ)',
    short: 'Y-Δ',
    startMultiplier: 2.2,
    torquePct: '33–60%',
    recRange: '7.5 – 30 kW',
    desc: 'Giảm dòng khởi động còn 1/3 DOL. Lưu ý đi 6 lõi dây từ tủ ra động cơ (2 sợi cáp 3 lõi).',
  },
  {
    id: 'soft',
    label: 'Khởi động mềm (Soft)',
    short: 'Soft',
    startMultiplier: 3.0,
    torquePct: 'Điều chỉnh êm',
    recRange: '15 – 110 kW',
    desc: 'Khởi động/dừng êm, giảm giật dây curoa, chỉ cần 3 dây + PE từ tủ ra quạt.',
  },
  {
    id: 'vfd',
    label: 'Biến tần (VFD)',
    short: 'VFD',
    startMultiplier: 1.3,
    torquePct: '100–150%',
    recRange: 'Mọi công suất',
    desc: 'Dòng khởi động thấp nhất, điều chỉnh lưu lượng gió linh hoạt & tiết kiệm điện năng.',
  },
];

export function defaultMotorEfficiency(kw) {
  if (kw <= 1.5) return 0.80;
  if (kw <= 4.0) return 0.85;
  if (kw <= 11) return 0.88;
  if (kw <= 30) return 0.91;
  return 0.93;
}

export function recommendStarter(kw, phases) {
  if (phases === 1) return 'dol';
  if (kw <= 5.5) return 'dol';
  if (kw <= 22) return 'sd';
  if (kw <= 55) return 'soft';
  return 'vfd';
}

export function pickIecMotorKw(requiredKw) {
  return IEC_MOTOR_KW.find((k) => k >= requiredKw) || IEC_MOTOR_KW[IEC_MOTOR_KW.length - 1];
}

export function calculateFanElectrical(input) {
  const mode = input.mode || 'motor'; // 'motor' | 'airflow'
  let motorKw = Math.max(0.18, Number(input.motorKw) || 2.2);
  let shaftKw = motorKw;

  if (mode === 'airflow') {
    const flowLs = Math.max(10, Number(input.airflowLs) || 500);
    const espPa = Math.max(20, Number(input.pressurePa) || 350);
    const fanEff = Math.min(0.88, Math.max(0.35, Number(input.fanEff) || 0.65));
    const airKw = ((flowLs / 1000) * espPa) / 1000;
    shaftKw = airKw / fanEff;
    motorKw = pickIecMotorKw(shaftKw * 1.15); // 15% motor margin
  }

  const phases = Number(input.phases) === 1 ? 1 : 3;
  const voltageV = phases === 1 ? 220 : 380;
  const cosPhi = Math.min(0.98, Math.max(0.65, Number(input.cosPhi) || 0.85));
  const motorEff = Math.min(0.96, Math.max(0.65, Number(input.motorEff) || defaultMotorEfficiency(motorKw)));
  const lengthM = Math.max(1, Number(input.lengthM) || 30);
  const maxDropPct = Math.min(8, Math.max(1, Number(input.maxDropPct) || 3));
  const conductor = input.conductor === 'al' ? 'al' : 'cu';
  const isFireRated = Boolean(input.isFireRated);

  // Starter selection (1-phase uses DOL or VFD)
  let starterId = input.starterId || recommendStarter(motorKw, phases);
  if (phases === 1 && starterId === 'sd') starterId = 'dol';
  const starter = STARTER_TYPES.find((s) => s.id === starterId) || STARTER_TYPES[0];
  const recommendedStarterId = recommendStarter(motorKw, phases);

  // Input electrical power & rated current
  const inputPowerKw = motorKw / motorEff;
  const apparentKva = inputPowerKw / cosPhi;
  const ratedCurrentA = phases === 1
    ? (inputPowerKw * 1000) / (voltageV * cosPhi)
    : (inputPowerKw * 1000) / (Math.sqrt(3) * voltageV * cosPhi);

  // Starting current
  const startCurrentA = ratedCurrentA * starter.startMultiplier;

  // Breaker sizing (1.25× Iđm minimum, or 1.35× for DOL heavy start)
  const breakerFactor = starter.id === 'dol' && motorKw >= 4 ? 1.35 : 1.25;
  const requiredBreakerA = ratedCurrentA * breakerFactor;
  const breakerA = STANDARD_BREAKERS_A.find((b) => b >= requiredBreakerA) || STANDARD_BREAKERS_A[STANDARD_BREAKERS_A.length - 1];
  const breakerType = phases === 1
    ? (breakerA <= 63 ? 'MCB 2P (C-curve)' : 'MCCB 2P')
    : (breakerA <= 63 ? 'MCB 3P (D-curve) / MCCB' : 'MCCB 3P');

  // Cable sizing — check both ampacity (≥ max(1.25×Iđm, breaker)) & voltage drop
  const isStarDelta = starter.id === 'sd' && phases === 3;
  // For Y-Δ with 2 cables in parallel (6 wires to motor terminals), each cable carries I_line / √3
  const cableCurrentA = isStarDelta ? ratedCurrentA / Math.sqrt(3) : ratedCurrentA;
  const requiredAmpacityA = isStarDelta
    ? Math.max(cableCurrentA * 1.25, breakerA / Math.sqrt(3))
    : Math.max(ratedCurrentA * 1.25, breakerA * 0.95);

  const rho = conductor === 'al' ? RHO_AL : RHO_CU;
  const alFactor = conductor === 'al' ? 0.78 : 1.0;

  // Voltage drop formula (single run length L):
  //   1-phase: ΔU = 2 * I * L * ρ / S
  //   3-phase: ΔU = √3 * I * L * ρ / S
  const calcDropPct = (sMm2) => {
    const dropV = phases === 1
      ? (2 * cableCurrentA * lengthM * rho) / sMm2
      : (Math.sqrt(3) * cableCurrentA * lengthM * rho) / sMm2;
    return (dropV / voltageV) * 100;
  };

  let chosenCable = CABLE_TABLE_CU_XLPE[CABLE_TABLE_CU_XLPE.length - 1];
  let limitedBy = 'ampacity';
  for (const row of CABLE_TABLE_CU_XLPE) {
    const iz = (phases === 1 ? row.iz1p : row.iz3p) * alFactor;
    const dropPct = calcDropPct(row.mm2);
    if (iz >= requiredAmpacityA) {
      if (dropPct <= maxDropPct) {
        chosenCable = row;
        break;
      }
      limitedBy = 'voltage_drop';
    }
  }

  const finalAmpacityA = (phases === 1 ? chosenCable.iz1p : chosenCable.iz3p) * alFactor;
  const voltageDropPct = calcDropPct(chosenCable.mm2);
  const voltageDropV = (voltageDropPct / 100) * voltageV;

  // Human-readable cable spec string (VN MEP convention)
  const insulation = isFireRated ? 'FR-Cu/Mica/XLPE/FR-PVC' : `${conductor === 'al' ? 'Al' : 'Cu'}/XLPE/PVC`;
  let cableSpec = '';
  if (phases === 1) {
    cableSpec = `${insulation} 2×${chosenCable.mm2} + E${chosenCable.peMm2} mm²`;
  } else if (isStarDelta) {
    cableSpec = `2×(3×${chosenCable.mm2}) + E${chosenCable.peMm2} mm² (${insulation})`;
  } else {
    cableSpec = `${insulation} 3×${chosenCable.mm2} + E${chosenCable.peMm2} mm²`;
  }

  // Warnings / engineering notes
  const warnings = [];
  let statusLevel = 'ok';
  let statusLabel = 'Đạt tiêu chuẩn';

  if (phases === 1 && motorKw > 3.0) {
    statusLevel = 'warn';
    statusLabel = 'Nên dùng 3 pha';
    warnings.push('Động cơ > 3 kW nên dùng nguồn 3 pha 380V để giảm dòng & sụt áp.');
  }
  if (starter.id === 'dol' && phases === 3 && motorKw >= 7.5) {
    statusLevel = 'warn';
    statusLabel = 'Cân nhắc Y-Δ / Soft';
    warnings.push(`Quạt ${motorKw} kW khởi động trực tiếp (DOL) gây dòng I_kđ ≈ ${startCurrentA.toFixed(0)} A — nên chuyển sang Y-Δ hoặc Khởi động mềm.`);
  }
  if (isStarDelta && !isFireRated) {
    warnings.push('Y-Δ cần kéo 6 dây pha (2 sợi cáp 3 lõi) từ tủ điều khiển đến hộp đấu dây motor.');
  }
  if (isFireRated) {
    warnings.push('Quạt hút khói PCCC: dùng cáp chống cháy chịu nhiệt ≥ 750°C/90 phút; rơ-le nhiệt chỉ báo lỗi, không ngắt nguồn khi có tín hiệu cháy.');
  }
  if (starter.id === 'vfd' && lengthM > 50) {
    warnings.push('Khoảng cách cáp biến tần > 50 m — nên lắp cuộn kháng ngõ ra (Output Choke) hoặc dùng cáp bọc giáp chống nhiễu.');
  }
  if (voltageDropPct > maxDropPct) {
    statusLevel = 'error';
    statusLabel = 'Sụt áp cao';
    warnings.push(`Sụt áp ${voltageDropPct.toFixed(2)}% vượt ngưỡng ${maxDropPct}% — tăng tiết diện cáp hoặc giảm chiều dài tuyến.`);
  }

  return {
    mode,
    motorKw,
    shaftKw,
    inputPowerKw,
    apparentKva,
    phases,
    voltageV,
    cosPhi,
    motorEff,
    ratedCurrentA,
    startCurrentA,
    starter,
    recommendedStarterId,
    isStarDelta,
    isFireRated,
    breakerA,
    breakerType,
    cable: chosenCable,
    cableAmpacityA: finalAmpacityA,
    cableSpec,
    limitedBy,
    lengthM,
    voltageDropPct,
    voltageDropV,
    status: {
      level: statusLevel,
      label: statusLabel,
      notes: warnings.length ? warnings : ['Tiết diện cáp, CB bảo vệ và kiểu khởi động đạt chuẩn TCVN 7447 / IEC 60364.'],
    },
  };
}
