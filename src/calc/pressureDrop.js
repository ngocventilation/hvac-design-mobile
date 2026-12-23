/**
 * HVAC Static Pressure Drop & Fan Power Engine
 * Straight duct friction + ASHRAE local loss coefficients (C / zeta) + component pressure drops.
 */
import { AIR_DENSITY_DEFAULT, calcRectDuctMetrics, calcRoundDuctMetrics } from './ductSizing.js';

export const FITTING_LIBRARY = [
  { id: 'elbow90_rect_vaned', name: 'Cút 90° vuông (có cánh hướng dòng)', category: 'Co / Cút', type: 'zeta', zeta: 0.22 },
  { id: 'elbow90_rect_radius', name: 'Cút 90° cong R/W = 1.0', category: 'Co / Cút', type: 'zeta', zeta: 0.30 },
  { id: 'elbow90_rect_sharp', name: 'Cút 90° vuông gấp (không cánh)', category: 'Co / Cút', type: 'zeta', zeta: 1.25 },
  { id: 'elbow90_round', name: 'Cút 90° tròn (R/D = 1.5)', category: 'Co / Cút', type: 'zeta', zeta: 0.24 },
  { id: 'elbow45', name: 'Cút 45° / Chếch', category: 'Co / Cút', type: 'zeta', zeta: 0.14 },
  { id: 'tee_straight', name: 'Tê đi thẳng (main)', category: 'Phụ kiện', type: 'zeta', zeta: 0.12 },
  { id: 'tee_branch', name: 'Tê rẽ nhánh 90° (branch)', category: 'Phụ kiện', type: 'zeta', zeta: 0.78 },
  { id: 'reducer', name: 'Côn thu / Côn chuyển tiết diện', category: 'Phụ kiện', type: 'zeta', zeta: 0.15 },
  { id: 'expander', name: 'Côn loe / Giãn (30°)', category: 'Phụ kiện', type: 'zeta', zeta: 0.35 },
  { id: 'offset_s', name: 'Z-offset / Uốn tránh dầm', category: 'Phụ kiện', type: 'zeta', zeta: 0.55 },
  { id: 'vcd', name: 'Van điều chỉnh lưu lượng (VCD mở)', category: 'Van / Thiết bị', type: 'zeta', zeta: 0.30 },
  { id: 'fd', name: 'Van chặn lửa (FD / MFD)', category: 'Van / Thiết bị', type: 'zeta', zeta: 0.25 },
  { id: 'nrd', name: 'Van một chiều (NRD)', category: 'Van / Thiết bị', type: 'zeta', zeta: 0.45 },
  { id: 'flex_3m', name: 'Ống mềm (mỗi đoạn ~1.5 m)', category: 'Phụ kiện', type: 'pa', fixedPa: 18 },
  { id: 'diffuser', name: 'Miệng gió khuếch tán / SAG', category: 'Miệng gió', type: 'pa', fixedPa: 25 },
  { id: 'louver', name: 'Cửa gió ngoài trời (Louver + lưới)', category: 'Miệng gió', type: 'pa', fixedPa: 45 },
  { id: 'filter_g4', name: 'Phin lọc bụi thô G4 (bẩn trung bình)', category: 'Thiết bị AHU', type: 'pa', fixedPa: 85 },
  { id: 'filter_f7', name: 'Phin lọc túi F7 (bẩn trung bình)', category: 'Thiết bị AHU', type: 'pa', fixedPa: 160 },
  { id: 'coil_fcu', name: 'Coil lạnh / Calorifier (FCU/AHU)', category: 'Thiết bị AHU', type: 'pa', fixedPa: 120 },
  { id: 'silencer', name: 'Tiêu âm (Silencer)', category: 'Thiết bị AHU', type: 'pa', fixedPa: 40 },
];

export const DEFAULT_PRESSURE_ITEMS = [
  { id: 'item_1', fittingId: 'elbow90_rect_vaned', qty: 3 },
  { id: 'item_2', fittingId: 'tee_branch', qty: 1 },
  { id: 'item_3', fittingId: 'vcd', qty: 2 },
  { id: 'item_4', fittingId: 'diffuser', qty: 1 },
  { id: 'item_5', fittingId: 'louver', qty: 1 },
];

/**
 * Calculate total static pressure drop along critical index run + fan power estimate.
 */
export function calculatePressureDrop(input) {
  const airflowM3h = Math.max(10, Number(input.airflowM3h) || 1200);
  const lengthM = Math.max(0, Number(input.lengthM) || 25);
  const shape = input.shape || 'rect';
  const roughnessMm = Number(input.roughnessMm ?? 0.09);
  const fanEfficiency = Math.min(0.88, Math.max(0.30, Number(input.fanEfficiency ?? 0.65)));
  const motorEfficiency = Math.min(0.96, Math.max(0.65, Number(input.motorEfficiency ?? 0.88)));
  const safetyPct = Math.min(35, Math.max(0, Number(input.safetyPct ?? 15)));

  const duct = shape === 'round'
    ? calcRoundDuctMetrics(airflowM3h, Number(input.diameterMm) || 355, roughnessMm, AIR_DENSITY_DEFAULT)
    : calcRectDuctMetrics(airflowM3h, Number(input.widthMm) || 400, Number(input.heightMm) || 250, roughnessMm, AIR_DENSITY_DEFAULT);

  const straightPa = duct.frictionPaPerM * lengthM;
  const pv = duct.dynamicPressurePa;

  let fittingPa = 0;
  let componentPa = 0;
  const itemResults = [];

  for (const row of input.items || []) {
    const def = FITTING_LIBRARY.find((f) => f.id === row.fittingId);
    if (!def) continue;
    const qty = Math.max(0, Number(row.qty) || 0);
    if (qty === 0) continue;

    const unitPa = def.type === 'zeta' ? def.zeta * pv : def.fixedPa;
    const totalPa = unitPa * qty;

    if (def.type === 'zeta') fittingPa += totalPa;
    else componentPa += totalPa;

    itemResults.push({
      id: row.id,
      fittingId: def.id,
      name: def.name,
      category: def.category,
      type: def.type,
      zeta: def.zeta,
      qty,
      unitPa,
      totalPa,
    });
  }

  const rawTotalPa = straightPa + fittingPa + componentPa;
  const safetyPa = rawTotalPa * (safetyPct / 100);
  const designTotalPa = rawTotalPa + safetyPa;

  // Fan shaft & electrical power: P = Q * dP / efficiency
  const qM3s = airflowM3h / 3600;
  const airPowerW = qM3s * designTotalPa;
  const shaftPowerW = airPowerW / fanEfficiency;
  const motorInputKw = shaftPowerW / motorEfficiency / 1000;

  return {
    duct,
    straightPa,
    fittingPa,
    componentPa,
    rawTotalPa,
    safetyPa,
    designTotalPa,
    itemResults,
    airPowerW,
    shaftPowerKw: shaftPowerW / 1000,
    motorInputKw,
  };
}
