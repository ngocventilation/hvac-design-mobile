/**
 * HVAC Unit Conversion Utilities (SI <-> Imperial)
 * Default engineering base inside all engines is SI:
 *   Power/Cooling Load: W (displayed kW | BTU/h, RT)
 *   Airflow: m3/s (displayed m3/h, L/s | CFM)
 *   Length/Duct dim: mm (displayed mm | in)
 *   Run length: m (displayed m | ft)
 *   Area: m2 (displayed m2 | ft2)
 *   Velocity: m/s (displayed m/s | fpm)
 *   Pressure: Pa (displayed Pa | inWG)
 *   Friction rate: Pa/m (displayed Pa/m | inWG/100ft)
 *   Temperature: C (displayed C | F)
 *   Mass: kg (displayed kg | lb)
 */

export const FACTORS = {
  // Power
  W_TO_BTU_H: 3.412141633,
  KW_TO_RT: 1 / 3.5168525, // 1 RT = 12,000 BTU/h = 3.51685 kW
  KW_TO_HP_AC: 1 / 0.7457, // Mechanical HP; nominal AC "Ngựa" ~ 2.64 kW cooling (9000 BTU/h)
  BTU_H_TO_KW: 1 / 3412.141633,

  // Airflow
  M3H_TO_LS: 1 / 3.6,
  LS_TO_M3H: 3.6,
  M3H_TO_CFM: 1 / 1.6990108,
  CFM_TO_M3H: 1.6990108,
  LS_TO_CFM: 2.11888,

  // Geometry
  MM_TO_IN: 1 / 25.4,
  IN_TO_MM: 25.4,
  M_TO_FT: 3.280839895,
  FT_TO_M: 0.3048,
  M2_TO_FT2: 10.7639104,
  FT2_TO_M2: 0.09290304,

  // Velocity
  MS_TO_FPM: 196.850394,
  FPM_TO_MS: 1 / 196.850394,

  // Pressure
  PA_TO_INWG: 1 / 249.08891,
  INWG_TO_PA: 249.08891,
  PA_M_TO_INWG_100FT: (1 / 249.08891) * 30.48, // 1 Pa/m * 30.48 m / 249.08891 Pa/inWG

  // Weight
  KG_TO_LB: 2.20462262,
};

export function cToF(c) {
  return c * 9 / 5 + 32;
}

export function fToC(f) {
  return (f - 32) * 5 / 9;
}

export function deltaCToF(dc) {
  return dc * 9 / 5;
}

export function round(val, decimals = 1) {
  if (!Number.isFinite(val)) return 0;
  const p = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * p) / p;
}

export function fmt(val, decimals = 1) {
  if (!Number.isFinite(val)) return '—';
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPower(kw, system = 'SI') {
  if (system === 'IP') {
    const btuh = kw * 1000 * FACTORS.W_TO_BTU_H;
    if (btuh >= 36000) {
      return { value: fmt(btuh / 12000, 2), unit: 'RT', alt: `${fmt(btuh, 0)} BTU/h` };
    }
    return { value: fmt(btuh, 0), unit: 'BTU/h', alt: `${fmt(kw * FACTORS.KW_TO_RT, 2)} RT` };
  }
  const btuh = kw * 1000 * FACTORS.W_TO_BTU_H;
  return { value: fmt(kw, 2), unit: 'kW', alt: `${fmt(btuh, 0)} BTU/h` };
}

export function formatAirflow(m3h, system = 'SI') {
  if (system === 'IP') {
    const cfm = m3h * FACTORS.M3H_TO_CFM;
    return { value: fmt(cfm, 0), unit: 'CFM', alt: `${fmt(m3h, 0)} m³/h` };
  }
  const ls = m3h * FACTORS.M3H_TO_LS;
  return { value: fmt(m3h, 0), unit: 'm³/h', alt: `${fmt(ls, 1)} L/s` };
}

export function formatVelocity(ms, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(ms * FACTORS.MS_TO_FPM, 0), unit: 'FPM', alt: `${fmt(ms, 2)} m/s` };
  }
  return { value: fmt(ms, 2), unit: 'm/s', alt: `${fmt(ms * FACTORS.MS_TO_FPM, 0)} FPM` };
}

export function formatPressure(pa, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(pa * FACTORS.PA_TO_INWG, 3), unit: 'inWG', alt: `${fmt(pa, 1)} Pa` };
  }
  return { value: fmt(pa, 1), unit: 'Pa', alt: `${fmt(pa * FACTORS.PA_TO_INWG, 3)} inWG` };
}

export function formatFrictionRate(paPerM, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(paPerM * FACTORS.PA_M_TO_INWG_100FT, 3), unit: 'inWG/100ft', alt: `${fmt(paPerM, 2)} Pa/m` };
  }
  return { value: fmt(paPerM, 2), unit: 'Pa/m', alt: `${fmt(paPerM * FACTORS.PA_M_TO_INWG_100FT, 3)} inWG/100ft` };
}

export function formatDimMm(mm, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(mm * FACTORS.MM_TO_IN, 1), unit: 'in' };
  }
  return { value: fmt(mm, 0), unit: 'mm' };
}

export function formatArea(m2, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(m2 * FACTORS.M2_TO_FT2, 1), unit: 'ft²' };
  }
  return { value: fmt(m2, 1), unit: 'm²' };
}

export function formatLength(m, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(m * FACTORS.M_TO_FT, 1), unit: 'ft' };
  }
  return { value: fmt(m, 1), unit: 'm' };
}

export function formatTemp(c, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(cToF(c), 1), unit: '°F' };
  }
  return { value: fmt(c, 1), unit: '°C' };
}

export function formatWeight(kg, system = 'SI') {
  if (system === 'IP') {
    return { value: fmt(kg * FACTORS.KG_TO_LB, 1), unit: 'lb' };
  }
  return { value: fmt(kg, 1), unit: 'kg' };
}
