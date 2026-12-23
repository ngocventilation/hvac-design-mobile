/**
 * HVAC Unit Converter Engine — 7 core engineering categories
 * Base unit per category handles exact linear conversions; temperature uses affine °C base.
 */

export const CONVERTER_CATEGORIES = [
  {
    id: 'airflow',
    label: 'Lưu lượng gió',
    defaultVal: 500,
    defaultUnit: 'ls',
    units: [
      { id: 'ls', label: 'Lít / giây', sym: 'L/s', toBase: 1, decimals: 2 },
      { id: 'm3h', label: 'Mét khối / giờ', sym: 'm³/h', toBase: 1 / 3.6, decimals: 1 },
      { id: 'cfm', label: 'Feet khối / phút', sym: 'CFM', toBase: 0.471947443, decimals: 1 },
      { id: 'cmm', label: 'Mét khối / phút', sym: 'm³/min', toBase: 16.6666667, decimals: 2 },
      { id: 'm3s', label: 'Mét khối / giây', sym: 'm³/s', toBase: 1000, decimals: 4 },
    ],
    presets: [
      { label: '100 L/s', val: 100, unit: 'ls' },
      { label: '500 L/s', val: 500, unit: 'ls' },
      { label: '1000 m³/h', val: 1000, unit: 'm3h' },
      { label: '1000 CFM', val: 1000, unit: 'cfm' },
    ],
  },
  {
    id: 'power',
    label: 'Công suất lạnh',
    defaultVal: 10,
    defaultUnit: 'kw',
    units: [
      { id: 'kw', label: 'Kilowatt lạnh', sym: 'kW', toBase: 1, decimals: 3 },
      { id: 'btuh', label: 'BTU / giờ', sym: 'BTU/h', toBase: 1 / 3412.141633, decimals: 0 },
      { id: 'rt', label: 'Ton lạnh (US)', sym: 'RT', toBase: 3.5168525, decimals: 3 },
      { id: 'hp_ac', label: 'Ngựa lạnh (~9000 BTU/h)', sym: 'HP lạnh', toBase: 2.637639, decimals: 2 },
      { id: 'kcalh', label: 'Kilocalorie / giờ', sym: 'kcal/h', toBase: 1 / 859.8452279, decimals: 1 },
      { id: 'w', label: 'Watt', sym: 'W', toBase: 0.001, decimals: 0 },
    ],
    presets: [
      { label: '1 RT', val: 1, unit: 'rt' },
      { label: '12,000 BTU/h', val: 12000, unit: 'btuh' },
      { label: '10 kW', val: 10, unit: 'kw' },
      { label: '100 RT', val: 100, unit: 'rt' },
    ],
  },
  {
    id: 'pressure',
    label: 'Áp suất / Cột áp',
    defaultVal: 250,
    defaultUnit: 'pa',
    units: [
      { id: 'pa', label: 'Pascal', sym: 'Pa', toBase: 1, decimals: 1 },
      { id: 'kpa', label: 'Kilopascal', sym: 'kPa', toBase: 1000, decimals: 3 },
      { id: 'inwg', label: 'Inch cột nước', sym: 'inWG', toBase: 249.08891, decimals: 3 },
      { id: 'mmwc', label: 'mm cột nước', sym: 'mmH₂O', toBase: 9.80665, decimals: 2 },
      { id: 'mh2o', label: 'Mét cột nước', sym: 'mH₂O', toBase: 9806.65, decimals: 3 },
      { id: 'fth2o', label: 'Feet cột nước', sym: 'ftH₂O', toBase: 2989.06692, decimals: 3 },
      { id: 'bar', label: 'Bar', sym: 'bar', toBase: 100000, decimals: 5 },
      { id: 'psi', label: 'PSI (lb/in²)', sym: 'psi', toBase: 6894.75729, decimals: 4 },
    ],
    presets: [
      { label: '100 Pa', val: 100, unit: 'pa' },
      { label: '1 inWG', val: 1, unit: 'inwg' },
      { label: '10 mH₂O', val: 10, unit: 'mh2o' },
      { label: '1 bar', val: 1, unit: 'bar' },
    ],
  },
  {
    id: 'velocity',
    label: 'Vận tốc',
    defaultVal: 6,
    defaultUnit: 'ms',
    units: [
      { id: 'ms', label: 'Mét / giây', sym: 'm/s', toBase: 1, decimals: 2 },
      { id: 'fpm', label: 'Feet / phút', sym: 'FPM', toBase: 1 / 196.850394, decimals: 0 },
      { id: 'fts', label: 'Feet / giây', sym: 'ft/s', toBase: 0.3048, decimals: 2 },
      { id: 'kmh', label: 'Kilômét / giờ', sym: 'km/h', toBase: 1 / 3.6, decimals: 2 },
    ],
    presets: [
      { label: '1.5 m/s', val: 1.5, unit: 'ms' },
      { label: '6 m/s', val: 6, unit: 'ms' },
      { label: '1000 FPM', val: 1000, unit: 'fpm' },
    ],
  },
  {
    id: 'waterflow',
    label: 'Lưu lượng nước',
    defaultVal: 10,
    defaultUnit: 'ls',
    units: [
      { id: 'ls', label: 'Lít / giây', sym: 'L/s', toBase: 1, decimals: 3 },
      { id: 'm3h', label: 'Mét khối / giờ', sym: 'm³/h', toBase: 1 / 3.6, decimals: 2 },
      { id: 'lpm', label: 'Lít / phút', sym: 'L/min', toBase: 1 / 60, decimals: 1 },
      { id: 'gpm', label: 'Gallon / phút (US)', sym: 'GPM', toBase: 3.785411784 / 60, decimals: 2 },
    ],
    presets: [
      { label: '1 L/s', val: 1, unit: 'ls' },
      { label: '10 m³/h', val: 10, unit: 'm3h' },
      { label: '24 GPM', val: 24, unit: 'gpm' },
    ],
  },
  {
    id: 'temp',
    label: 'Nhiệt độ',
    isAffine: true,
    defaultVal: 24,
    defaultUnit: 'c',
    units: [
      { id: 'c', label: 'Độ C (Celsius)', sym: '°C', decimals: 2 },
      { id: 'f', label: 'Độ F (Fahrenheit)', sym: '°F', decimals: 2 },
      { id: 'k', label: 'Kelvin', sym: 'K', decimals: 2 },
    ],
    presets: [
      { label: '7°C (CHWS)', val: 7, unit: 'c' },
      { label: '12°C (CHWR)', val: 12, unit: 'c' },
      { label: '24°C', val: 24, unit: 'c' },
      { label: '95°F', val: 95, unit: 'f' },
    ],
  },
  {
    id: 'length',
    label: 'Kích thước',
    defaultVal: 1180,
    defaultUnit: 'mm',
    units: [
      { id: 'mm', label: 'Milimét', sym: 'mm', toBase: 1, decimals: 2 },
      { id: 'cm', label: 'Centimét', sym: 'cm', toBase: 10, decimals: 2 },
      { id: 'm', label: 'Mét', sym: 'm', toBase: 1000, decimals: 4 },
      { id: 'in', label: 'Inch', sym: 'in', toBase: 25.4, decimals: 3 },
      { id: 'ft', label: 'Feet', sym: 'ft', toBase: 304.8, decimals: 4 },
    ],
    presets: [
      { label: '1180 mm', val: 1180, unit: 'mm' },
      { label: '1 in', val: 1, unit: 'in' },
      { label: '1 ft', val: 1, unit: 'ft' },
    ],
  },
];

export function convertCategoryValue(categoryId, value, fromUnitId) {
  const cat = CONVERTER_CATEGORIES.find((c) => c.id === categoryId) || CONVERTER_CATEGORIES[0];
  const n = Number(value);
  const safeVal = Number.isFinite(n) ? n : 0;

  if (cat.isAffine) {
    let baseC = safeVal;
    if (fromUnitId === 'f') baseC = (safeVal - 32) * (5 / 9);
    else if (fromUnitId === 'k') baseC = safeVal - 273.15;

    return {
      category: cat,
      results: cat.units.map((u) => {
        let out = baseC;
        if (u.id === 'f') out = baseC * (9 / 5) + 32;
        else if (u.id === 'k') out = baseC + 273.15;
        return { ...u, value: out };
      }),
    };
  }

  const fromUnit = cat.units.find((u) => u.id === fromUnitId) || cat.units[0];
  const baseVal = safeVal * fromUnit.toBase;

  return {
    category: cat,
    results: cat.units.map((u) => ({
      ...u,
      value: baseVal / u.toBase,
    })),
  };
}
