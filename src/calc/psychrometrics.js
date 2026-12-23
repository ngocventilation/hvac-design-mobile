/**
 * Psychrometric / Moist Air Properties Engine (ASHRAE Fundamentals Ch. 1)
 * Supports 3 input pairs:
 *   - 'rh': Dry-bulb (DB) + Relative Humidity (RH)
 *   - 'wb': Dry-bulb (DB) + Wet-bulb (WB)
 *   - 'dp': Dry-bulb (DB) + Dew-point (DP)
 *
 * Standard reference pressure: 101.325 kPa (sea level).
 */

export const AIR_STATE_PRESETS = [
  { id: 'office_in', label: 'VP trong nhà', dbC: 24, rh: 55, pressureKpa: 101.325 },
  { id: 'hcmc_out', label: 'TP.HCM mùa hè', dbC: 35, rh: 65, pressureKpa: 101.325 },
  { id: 'hanoi_out', label: 'Hà Nội mùa hè', dbC: 36, rh: 68, pressureKpa: 101.325 },
  { id: 'danang_out', label: 'Đà Nẵng', dbC: 37, rh: 60, pressureKpa: 101.325 },
  { id: 'supply_coil', label: 'Gió cấp AHU', dbC: 14, rh: 90, pressureKpa: 101.325 },
  { id: 'dalat_out', label: 'Đà Lạt (1500m)', dbC: 22, rh: 75, pressureKpa: 84.56 },
  { id: 'cold_room', label: 'Kho mát 4°C', dbC: 4, rh: 85, pressureKpa: 101.325 },
];

/**
 * Saturation vapor pressure (Pa) over liquid water (Magnus-Tetens / Buck approx).
 */
export function satVaporPressurePa(tC) {
  if (tC >= 0) {
    return 610.78 * Math.exp((17.27 * tC) / (tC + 237.3));
  }
  // Over ice for tC < 0
  return 610.78 * Math.exp((21.875 * tC) / (tC + 265.5));
}

/**
 * Dew-point temperature (°C) from partial vapor pressure (Pa).
 */
export function dewPointFromVaporPressure(pwPa) {
  const pw = Math.max(10, pwPa);
  const ln = Math.log(pw / 610.78);
  return (237.3 * ln) / (17.27 - ln);
}

/**
 * Humidity ratio W (kg water / kg dry air) from partial vapor pressure (Pa) & total pressure (Pa).
 */
export function humidityRatioFromPw(pwPa, pTotalPa) {
  const pw = Math.min(pwPa, pTotalPa * 0.99);
  return (0.621945 * pw) / Math.max(100, pTotalPa - pw);
}

/**
 * Moist air specific enthalpy (kJ / kg dry air).
 */
export function moistAirEnthalpyKjKg(tC, wKgKg) {
  return 1.006 * tC + wKgKg * (2501 + 1.86 * tC);
}

/**
 * Specific volume (m3 / kg dry air).
 */
export function specificVolumeM3Kg(tC, wKgKg, pTotalPa) {
  const rDa = 287.042; // J/(kg·K)
  const tK = tC + 273.15;
  return (rDa * tK * (1 + 1.607858 * wKgKg)) / Math.max(1000, pTotalPa);
}

/**
 * Humidity ratio W from dry-bulb & wet-bulb (ASHRAE psychrometric balance).
 */
export function humidityRatioFromDbWb(dbC, wbC, pTotalPa) {
  const pwsWb = satVaporPressurePa(wbC);
  const wsWb = humidityRatioFromPw(pwsWb, pTotalPa);
  if (wbC >= 0) {
    const num = (2501 - 2.326 * wbC) * wsWb - 1.006 * (dbC - wbC);
    const den = 2501 + 1.86 * dbC - 4.186 * wbC;
    return Math.max(0, num / den);
  }
  const num = (2830 - 0.24 * wbC) * wsWb - 1.006 * (dbC - wbC);
  const den = 2830 + 1.86 * dbC - 2.1 * wbC;
  return Math.max(0, num / den);
}

/**
 * Solve wet-bulb temperature (°C) given DB (°C), W (kg/kg), and total pressure (Pa).
 */
export function solveWetBulbC(dbC, targetW, pTotalPa) {
  let lo = -30;
  let hi = dbC;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const wMid = humidityRatioFromDbWb(dbC, mid, pTotalPa);
    if (wMid < targetW) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Compute full psychrometric state from input pair.
 */
export function calculateAirProperties(input) {
  const mode = input.mode || 'rh'; // 'rh' | 'wb' | 'dp'
  const dbC = Math.min(80, Math.max(-20, Number(input.dbC ?? 24)));
  const pressureKpa = Math.min(110, Math.max(60, Number(input.pressureKpa ?? 101.325)));
  const pTotalPa = pressureKpa * 1000;
  const pwsPa = satVaporPressurePa(dbC);

  let pwPa;
  let wKgKg;
  let rhPct;
  let wbC;
  let dpC;

  if (mode === 'wb') {
    wbC = Math.min(dbC, Math.max(-25, Number(input.wbC ?? 18)));
    wKgKg = humidityRatioFromDbWb(dbC, wbC, pTotalPa);
    pwPa = Math.min(pwsPa, (wKgKg * pTotalPa) / (0.621945 + wKgKg));
    rhPct = Math.min(100, Math.max(0, (pwPa / pwsPa) * 100));
    dpC = pwPa > 10 ? Math.min(dbC, dewPointFromVaporPressure(pwPa)) : -30;
  } else if (mode === 'dp') {
    dpC = Math.min(dbC, Math.max(-25, Number(input.dpC ?? 14)));
    pwPa = Math.min(pwsPa, satVaporPressurePa(dpC));
    rhPct = Math.min(100, Math.max(0, (pwPa / pwsPa) * 100));
    wKgKg = humidityRatioFromPw(pwPa, pTotalPa);
    wbC = solveWetBulbC(dbC, wKgKg, pTotalPa);
  } else {
    rhPct = Math.min(100, Math.max(1, Number(input.rh ?? 55)));
    pwPa = (rhPct / 100) * pwsPa;
    wKgKg = humidityRatioFromPw(pwPa, pTotalPa);
    dpC = Math.min(dbC, dewPointFromVaporPressure(pwPa));
    wbC = solveWetBulbC(dbC, wKgKg, pTotalPa);
  }

  const enthalpyKjKg = moistAirEnthalpyKjKg(dbC, wKgKg);
  const specificVolM3Kg = specificVolumeM3Kg(dbC, wKgKg, pTotalPa);
  const densityKgM3 = (1 + wKgKg) / specificVolM3Kg; // Moist air density
  const dryDensityKgM3 = 1 / specificVolM3Kg; // Dry air density
  const absHumidityGm3 = (wKgKg * 1000) / specificVolM3Kg; // g water / m3 moist air

  // Quick comfort check (TCVN 5687 / ASHRAE 55 summer band ~ 22-26°C, 40-65% RH)
  let comfortLevel = 'ok';
  let comfortLabel = 'Vùng tiện nghi';
  let comfortNote = 'Nằm trong dải tiện nghi nhiệt ẩm điều hòa (22–26°C, 40–65% RH).';
  if (dbC < 18 || dbC > 28 || rhPct > 75 || rhPct < 30) {
    comfortLevel = 'warn';
    comfortLabel = 'Ngoài vùng tiện nghi';
    comfortNote = dbC > 28
      ? 'Không khí nóng ẩm — cần làm lạnh và tách ẩm trước khi cấp vào phòng.'
      : dbC < 18
        ? 'Nhiệt độ thấp (gió cấp sau coil / kho mát).'
        : rhPct > 75
          ? 'Độ ẩm cao — lưu ý nguy cơ đọng sương hoặc nấm mốc.'
          : 'Không khí quá khô (< 30% RH).';
  }

  return {
    mode,
    dbC,
    wbC,
    dpC,
    rhPct,
    pressureKpa,
    wKgKg,
    wGKg: wKgKg * 1000,
    wGrLb: wKgKg * 7000, // grains water per lb dry air
    enthalpyKjKg,
    enthalpyBtuLb: enthalpyKjKg * 0.4299226,
    densityKgM3,
    dryDensityKgM3,
    specificVolM3Kg,
    absHumidityGm3,
    pwsKpa: pwsPa / 1000,
    pwKpa: pwPa / 1000,
    comfort: {
      level: comfortLevel,
      label: comfortLabel,
      note: comfortNote,
    },
  };
}
