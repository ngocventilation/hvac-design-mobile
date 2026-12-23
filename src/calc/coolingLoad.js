/**
 * HVAC Cooling Load Engine (TCVN 5687 & ASHRAE Fundamentals Simplified Heat Balance)
 * Returns detailed sensible & latent heat breakdown, SHR, supply airflow, and equipment recommendations.
 */

export const SPACE_PRESETS = [
  {
    id: 'office',
    label: 'Văn phòng',
    baseWPerM2: 145,
    lightingWm2: 12,
    equipmentWm2: 15,
    m2PerPerson: 10,
    personSensibleW: 75,
    personLatentW: 55,
    freshAirLsPerPerson: 7.5, // ~27 m3/h/person (TCVN 5687 / ASHRAE 62.1)
    freshAirLsPerM2: 0.3,
    achMin: 6,
    achMax: 10,
    indoorTempC: 24,
    indoorRH: 55,
    deltaTSupplyC: 10,
  },
  {
    id: 'bedroom',
    label: 'Phòng ngủ',
    baseWPerM2: 130,
    lightingWm2: 6,
    equipmentWm2: 5,
    m2PerPerson: 9,
    personSensibleW: 65,
    personLatentW: 40,
    freshAirLsPerPerson: 7.0,
    freshAirLsPerM2: 0.3,
    achMin: 4,
    achMax: 6,
    indoorTempC: 25,
    indoorRH: 55,
    deltaTSupplyC: 10,
  },
  {
    id: 'living',
    label: 'Phòng khách',
    baseWPerM2: 165,
    lightingWm2: 10,
    equipmentWm2: 10,
    m2PerPerson: 6,
    personSensibleW: 75,
    personLatentW: 55,
    freshAirLsPerPerson: 7.5,
    freshAirLsPerM2: 0.3,
    achMin: 5,
    achMax: 8,
    indoorTempC: 25,
    indoorRH: 55,
    deltaTSupplyC: 10,
  },
  {
    id: 'meeting',
    label: 'Phòng họp',
    baseWPerM2: 200,
    lightingWm2: 14,
    equipmentWm2: 12,
    m2PerPerson: 2.5,
    personSensibleW: 75,
    personLatentW: 55,
    freshAirLsPerPerson: 8.5,
    freshAirLsPerM2: 0.3,
    achMin: 8,
    achMax: 12,
    indoorTempC: 23,
    indoorRH: 50,
    deltaTSupplyC: 10,
  },
  {
    id: 'restaurant',
    label: 'Nhà hàng / Cafe',
    baseWPerM2: 250,
    lightingWm2: 16,
    equipmentWm2: 25,
    m2PerPerson: 1.8,
    personSensibleW: 80,
    personLatentW: 80,
    freshAirLsPerPerson: 10.0,
    freshAirLsPerM2: 0.9,
    achMin: 8,
    achMax: 15,
    indoorTempC: 24,
    indoorRH: 55,
    deltaTSupplyC: 10,
  },
  {
    id: 'retail',
    label: 'Cửa hàng / Showroom',
    baseWPerM2: 190,
    lightingWm2: 25,
    equipmentWm2: 12,
    m2PerPerson: 5,
    personSensibleW: 75,
    personLatentW: 60,
    freshAirLsPerPerson: 7.5,
    freshAirLsPerM2: 0.6,
    achMin: 6,
    achMax: 10,
    indoorTempC: 24,
    indoorRH: 55,
    deltaTSupplyC: 10,
  },
  {
    id: 'server',
    label: 'Phòng Server / Data',
    baseWPerM2: 450,
    lightingWm2: 8,
    equipmentWm2: 400,
    m2PerPerson: 30,
    personSensibleW: 75,
    personLatentW: 55,
    freshAirLsPerPerson: 5.0,
    freshAirLsPerM2: 0.1,
    achMin: 15,
    achMax: 30,
    indoorTempC: 20,
    indoorRH: 45,
    deltaTSupplyC: 11,
  },
  {
    id: 'classroom',
    label: 'Lớp học / Đào tạo',
    baseWPerM2: 185,
    lightingWm2: 12,
    equipmentWm2: 8,
    m2PerPerson: 2.2,
    personSensibleW: 70,
    personLatentW: 50,
    freshAirLsPerPerson: 7.5,
    freshAirLsPerM2: 0.6,
    achMin: 6,
    achMax: 10,
    indoorTempC: 24,
    indoorRH: 55,
    deltaTSupplyC: 10,
  },
];

// Glass solar heat gain factor (W/m2) for Vietnam latitude (~10°-21°N) with typical shading
export const ORIENTATION_SHGF = {
  N: { label: 'Bắc (N)', wPerM2: 120 },
  NE: { label: 'Đông Bắc (NE)', wPerM2: 200 },
  E: { label: 'Đông (E)', wPerM2: 310 },
  SE: { label: 'Đông Nam (SE)', wPerM2: 260 },
  S: { label: 'Nam (S)', wPerM2: 170 },
  SW: { label: 'Tây Nam (SW)', wPerM2: 330 },
  W: { label: 'Tây (W)', wPerM2: 380 },
  NW: { label: 'Tây Bắc (NW)', wPerM2: 230 },
};

export const SHADING_FACTORS = {
  none: { label: 'Không rèm', sc: 0.85 },
  blind: { label: 'Rèm trong / phim cách nhiệt', sc: 0.55 },
  lowE: { label: 'Kính Low-E / mái hiên', sc: 0.38 },
};

export const ROOF_TYPES = {
  internalFloor: { label: 'Tầng giữa (có điều hòa trên)', wPerM2: 8 },
  shadedRoof: { label: 'Mái tôn / bê tông cách nhiệt tốt', wPerM2: 24 },
  exposedRoof: { label: 'Mái bê tông phơi nắng trực tiếp', wPerM2: 45 },
};

export const CLIMATE_ZONES_VN = {
  south: { label: 'Miền Nam (TP.HCM)', outdoorDB: 35, outdoorRH: 65 },
  central: { label: 'Miền Trung (Đà Nẵng)', outdoorDB: 37, outdoorRH: 60 },
  north: { label: 'Miền Bắc (Hà Nội)', outdoorDB: 36, outdoorRH: 68 },
};

// Standard Vietnamese market cooling unit capacities (kW & nominal HP / BTU/h)
export const STANDARD_AC_SIZES_KW = [
  { kw: 2.64, hp: '1.0 HP', btu: 9000 },
  { kw: 3.52, hp: '1.5 HP', btu: 12000 },
  { kw: 5.28, hp: '2.0 HP', btu: 18000 },
  { kw: 7.03, hp: '2.5 HP', btu: 24000 },
  { kw: 8.79, hp: '3.0 HP', btu: 30000 },
  { kw: 10.55, hp: '4.0 HP', btu: 36000 },
  { kw: 12.31, hp: '4.5 HP', btu: 42000 },
  { kw: 14.07, hp: '5.0 HP', btu: 48000 },
  { kw: 17.58, hp: '6.0 HP', btu: 60000 },
];

/**
 * Saturation vapor pressure (Pa) via Magnus-Tetens formula
 */
export function saturationVaporPressurePa(tempC) {
  return 610.78 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

/**
 * Humidity ratio W (kg water / kg dry air) at standard sea-level pressure (101325 Pa)
 */
export function humidityRatio(tempC, rhPercent, pressurePa = 101325) {
  const pw = (rhPercent / 100) * saturationVaporPressurePa(tempC);
  return 0.62198 * pw / Math.max(1000, pressurePa - pw);
}

/**
 * Air density (kg/m3) approx at sea level
 */
export function airDensity(tempC, rhPercent = 50, pressurePa = 101325) {
  const tk = tempC + 273.15;
  const pw = (rhPercent / 100) * saturationVaporPressurePa(tempC);
  const pd = pressurePa - pw;
  return pd / (287.05 * tk) + pw / (461.495 * tk);
}

/**
 * Detailed room cooling load calculation.
 */
export function calculateCoolingLoad(input) {
  const area = Math.max(1, Number(input.area) || 0);
  const height = Math.max(2.0, Number(input.height) || 3.0);
  const volume = area * height;

  const outdoorDB = Number(input.outdoorDB ?? 35);
  const outdoorRH = Math.min(100, Math.max(10, Number(input.outdoorRH ?? 65)));
  const indoorDB = Number(input.indoorDB ?? 24);
  const indoorRH = Math.min(90, Math.max(20, Number(input.indoorRH ?? 55)));
  const deltaT = Math.max(0, outdoorDB - indoorDB);

  const occupants = Math.max(0, Number(input.occupants) || 0);
  const personSensible = Number(input.personSensibleW ?? 75);
  const personLatent = Number(input.personLatentW ?? 55);

  const lightingWm2 = Math.max(0, Number(input.lightingWm2 ?? 12));
  const equipmentWm2 = Math.max(0, Number(input.equipmentWm2 ?? 15));

  // Envelope: exposed walls + window glass + roof
  const glassArea = Math.max(0, Number(input.glassArea ?? 0));
  const orientation = ORIENTATION_SHGF[input.orientation] || ORIENTATION_SHGF.E;
  const shading = SHADING_FACTORS[input.shading] || SHADING_FACTORS.blind;
  const roof = ROOF_TYPES[input.roofType] || ROOF_TYPES.internalFloor;

  const exposedWallArea = Math.max(0, Number(input.exposedWallArea ?? 0));
  const wallU = Number(input.wallU ?? 1.8); // W/m2·K typical brick wall in VN
  const glassU = Number(input.glassU ?? 3.6); // W/m2·K single/tinted glass

  // Sensible Envelope loads (W)
  const wallLoadW = exposedWallArea * wallU * (deltaT + 3.5); // +3.5°C CLTD solar allowance
  const glassCondW = glassArea * glassU * deltaT;
  const glassSolarW = glassArea * orientation.wPerM2 * shading.sc;
  const roofLoadW = area * roof.wPerM2 * (deltaT / 11); // Normalized around 11K deltaT

  // Internal loads (W)
  const lightingLoadW = area * lightingWm2 * 0.95; // Usage/ballast factor
  const equipmentLoadW = area * equipmentWm2;
  const occupantSensibleW = occupants * personSensible;
  const occupantLatentW = occupants * personLatent;

  // Fresh air ventilation load (W) — TCVN 5687 / ASHRAE 62.1
  const preset = SPACE_PRESETS.find((p) => p.id === input.spaceType) || SPACE_PRESETS[0];
  const freshAirLs = input.freshAirLs != null
    ? Math.max(0, Number(input.freshAirLs))
    : occupants * preset.freshAirLsPerPerson + area * preset.freshAirLsPerM2;
  const freshAirM3h = freshAirLs * 3.6;
  const freshAirM3s = freshAirLs / 1000;

  const rhoOut = airDensity(outdoorDB, outdoorRH);
  const wOut = humidityRatio(outdoorDB, outdoorRH);
  const wIn = humidityRatio(indoorDB, indoorRH);
  const deltaW = Math.max(0, wOut - wIn);

  // Q_s = m_dot * Cp * dT (Cp = 1006 J/kg·K), Q_l = m_dot * h_fg * dW (h_fg = 2501000 J/kg)
  const mDotFresh = rhoOut * freshAirM3s;
  const freshSensibleW = mDotFresh * 1006 * deltaT;
  const freshLatentW = mDotFresh * 2501000 * deltaW;

  // Totals before safety factor
  const roomSensibleW = wallLoadW + glassCondW + glassSolarW + roofLoadW + lightingLoadW + equipmentLoadW + occupantSensibleW;
  const roomLatentW = occupantLatentW;

  const totalSensibleRawW = roomSensibleW + freshSensibleW;
  const totalLatentRawW = roomLatentW + freshLatentW;
  const totalRawW = totalSensibleRawW + totalLatentRawW;

  const safetyPct = Math.min(35, Math.max(0, Number(input.safetyFactorPct ?? 10)));
  const safetyMultiplier = 1 + safetyPct / 100;

  const totalSensibleW = totalSensibleRawW * safetyMultiplier;
  const totalLatentW = totalLatentRawW * safetyMultiplier;
  const totalLoadW = totalRawW * safetyMultiplier;
  const safetyLoadW = totalLoadW - totalRawW;

  const totalKw = totalLoadW / 1000;
  const sensibleKw = totalSensibleW / 1000;
  const latentKw = totalLatentW / 1000;
  const loadIntensityWm2 = totalLoadW / area;
  const shr = totalLoadW > 0 ? totalSensibleW / totalLoadW : 0.8;

  // Supply airflow based on room sensible heat & supply ΔT (typically 9-11°C)
  const deltaTSupply = Math.max(6, Number(input.deltaTSupplyC ?? 10));
  const supplyAirM3s = (roomSensibleW * safetyMultiplier) / (1.2 * 1006 * deltaTSupply);
  const supplyAirM3h = supplyAirM3s * 3600;
  const supplyAirLs = supplyAirM3s * 1000;
  const achievedAch = volume > 0 ? supplyAirM3h / volume : 0;

  // Equipment sizing recommendation
  const recommendation = recommendEquipment(totalKw, input.spaceType);

  return {
    area,
    height,
    volume,
    deltaT,
    breakdown: {
      envelopeW: (wallLoadW + glassCondW + glassSolarW + roofLoadW) * safetyMultiplier,
      wallW: wallLoadW * safetyMultiplier,
      glassW: (glassCondW + glassSolarW) * safetyMultiplier,
      roofW: roofLoadW * safetyMultiplier,
      lightingW: lightingLoadW * safetyMultiplier,
      equipmentW: equipmentLoadW * safetyMultiplier,
      occupantsSensibleW: occupantSensibleW * safetyMultiplier,
      occupantsLatentW: occupantLatentW * safetyMultiplier,
      freshSensibleW: freshSensibleW * safetyMultiplier,
      freshLatentW: freshLatentW * safetyMultiplier,
      safetyW: safetyLoadW,
    },
    totalRawKw: totalRawW / 1000,
    totalKw,
    sensibleKw,
    latentKw,
    btuh: totalLoadW * 3.412141633,
    rt: totalKw / 3.5168525,
    loadIntensityWm2,
    shr,
    freshAirM3h,
    freshAirLs,
    supplyAirM3h,
    supplyAirLs,
    achievedAch,
    recommendation,
  };
}

export function recommendEquipment(totalKw, spaceType = 'office') {
  if (totalKw <= 0) {
    return { systemType: 'Chưa xác định', units: '—', note: '' };
  }

  if (spaceType === 'server') {
    const qty = totalKw > 15 ? Math.ceil(totalKw / 12) : 1;
    return {
      systemType: 'Máy lạnh chính xác (PAC / Precision AC)',
      units: qty === 1 ? `1 + 1 dự phòng (N+1) × ${Math.ceil(totalKw)} kW` : `${qty} + 1 dự phòng × ${(totalKw / qty).toFixed(1)} kW`,
      note: 'SHR cao (~0.95), vận hành 24/7 kiểm soát nhiệt ẩm chặt.',
    };
  }

  // Single split / cassette up to ~17.5 kW
  if (totalKw <= 17.5) {
    const match = STANDARD_AC_SIZES_KW.find((s) => s.kw >= totalKw) || STANDARD_AC_SIZES_KW[STANDARD_AC_SIZES_KW.length - 1];
    const typeName = totalKw <= 7.1
      ? 'Split treo tường / Giấu trần nối ống gió'
      : 'Cassette âm trần / Giấu trần nối ống gió';
    return {
      systemType: typeName,
      units: `1 × ${match.hp} (${match.btu.toLocaleString('en-US')} BTU/h | ${match.kw.toFixed(1)} kW)`,
      note: `Tải yêu cầu ${totalKw.toFixed(2)} kW → chọn model gần nhất phía trên.`,
    };
  }

  // Multi-unit FCU / VRV indoor units
  if (totalKw <= 65) {
    const unitTarget = totalKw <= 30 ? 10.55 : 14.07; // 4.0 HP or 5.0 HP units
    const qty = Math.max(2, Math.ceil(totalKw / unitTarget));
    const perUnit = totalKw / qty;
    const match = STANDARD_AC_SIZES_KW.find((s) => s.kw >= perUnit) || STANDARD_AC_SIZES_KW[STANDARD_AC_SIZES_KW.length - 1];
    return {
      systemType: 'Hệ VRV/VRF hoặc Chiller FCU',
      units: `${qty} × ${match.hp} (${match.btu.toLocaleString('en-US')} BTU/h)`,
      note: `Tổng công suất lắp đặt: ${(qty * match.kw).toFixed(1)} kW.`,
    };
  }

  // Large zone -> AHU / Chiller
  const ahuQty = Math.ceil(totalKw / 55);
  return {
    systemType: 'Hệ Chiller + AHU / VRV tổ hợp lớn',
    units: `${ahuQty} × AHU ~${(totalKw / ahuQty).toFixed(0)} kW (~${(totalKw / ahuQty / 3.51685).toFixed(1)} RT)`,
    note: 'Nên chia zone & tích hợp hồi nhiệt (HRV/ERV) giảm tải gió tươi.',
  };
}
