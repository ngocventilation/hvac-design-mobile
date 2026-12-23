/**
 * HVAC Ventilation (ACH / TCVN 5687 / ASHRAE 62.1), Diffuser Quick Sizing & Fan Affinity Laws
 */

export const VENTILATION_SPACES = [
  { id: 'office', label: 'Văn phòng làm việc', achMin: 6, achRec: 8, achMax: 10, lsPerPerson: 7.5, lsPerM2: 0.3 },
  { id: 'meeting', label: 'Phòng họp', achMin: 8, achRec: 10, achMax: 12, lsPerPerson: 8.5, lsPerM2: 0.3 },
  { id: 'bedroom', label: 'Phòng ngủ', achMin: 4, achRec: 5, achMax: 6, lsPerPerson: 7.0, lsPerM2: 0.3 },
  { id: 'wc', label: 'Nhà vệ sinh (WC)', achMin: 10, achRec: 12, achMax: 15, lsPerPerson: 0, lsPerM2: 2.5 },
  { id: 'kitchen_home', label: 'Bếp gia đình', achMin: 10, achRec: 15, achMax: 20, lsPerPerson: 0, lsPerM2: 3.0 },
  { id: 'kitchen_comm', label: 'Bếp công nghiệp / Nhà hàng', achMin: 20, achRec: 30, achMax: 45, lsPerPerson: 0, lsPerM2: 5.0 },
  { id: 'parking', label: 'Tầng hầm gửi xe (bình thường)', achMin: 6, achRec: 6, achMax: 10, lsPerPerson: 0, lsPerM2: 1.5 },
  { id: 'parking_smoke', label: 'Tầng hầm (hút khói sự cố)', achMin: 9, achRec: 10, achMax: 12, lsPerPerson: 0, lsPerM2: 2.5 },
  { id: 'warehouse', label: 'Nhà kho / Xưởng nhẹ', achMin: 4, achRec: 6, achMax: 8, lsPerPerson: 5.0, lsPerM2: 0.6 },
  { id: 'restaurant', label: 'Khu ăn uống / Cafe', achMin: 8, achRec: 12, achMax: 15, lsPerPerson: 10.0, lsPerM2: 0.9 },
  { id: 'classroom', label: 'Lớp học', achMin: 6, achRec: 8, achMax: 10, lsPerPerson: 7.5, lsPerM2: 0.6 },
  { id: 'hospital', label: 'Phòng bệnh viện', achMin: 6, achRec: 8, achMax: 12, lsPerPerson: 10.0, lsPerM2: 0.6 },
];

export const DIFFUSER_PRESETS = [
  { id: 'sag_ceil', label: 'Khuếch tán trần (SAG 4 hướng)', faceVelMs: 2.5, freeAreaRatio: 0.62, maxThrowM: 4.5 },
  { id: 'rag_ceil', label: 'Miệng hồi trần (RAG / Nan T)', faceVelMs: 2.2, freeAreaRatio: 0.72, maxThrowM: 0 },
  { id: 'slot', label: 'Miệng gió khe (Linear Slot)', faceVelMs: 3.0, freeAreaRatio: 0.50, maxThrowM: 5.0 },
  { id: 'jet', label: 'Miệng gió cầu (Jet Nozzle)', faceVelMs: 6.0, freeAreaRatio: 0.85, maxThrowM: 12.0 },
  { id: 'louver', label: 'Cửa gió Louver ngoài trời', faceVelMs: 2.5, freeAreaRatio: 0.50, maxThrowM: 0 },
];

export function calculateVentilation(input) {
  const space = VENTILATION_SPACES.find((s) => s.id === input.spaceId) || VENTILATION_SPACES[0];
  const area = Math.max(1, Number(input.area) || 40);
  const height = Math.max(2.0, Number(input.height) || 3.0);
  const volume = area * height;
  const people = Math.max(0, Number(input.people) || 0);
  const achSelected = Math.max(0.5, Number(input.ach) || space.achRec);

  const flowByAchM3h = volume * achSelected;
  const flowByOccupancyLs = people * space.lsPerPerson + area * space.lsPerM2;
  const flowByOccupancyM3h = flowByOccupancyLs * 3.6;

  // TCVN 5687 / ASHRAE 62.1 governing airflow
  const designFlowM3h = Math.max(flowByAchM3h, flowByOccupancyM3h);
  const designFlowLs = designFlowM3h / 3.6;
  const governingMethod = flowByAchM3h >= flowByOccupancyM3h ? 'Theo bội số trao đổi gió (ACH)' : 'Theo số người & diện tích (TCVN/ASHRAE 62.1)';

  // Quick diffuser sizing
  const diffuser = DIFFUSER_PRESETS.find((d) => d.id === input.diffuserId) || DIFFUSER_PRESETS[0];
  const diffuserQty = Math.max(1, Number(input.diffuserQty) || 1);
  const flowPerDiffuserM3h = designFlowM3h / diffuserQty;
  const flowPerDiffuserM3s = flowPerDiffuserM3h / 3600;
  const neckAreaM2 = flowPerDiffuserM3s / diffuser.faceVelMs;
  const grossAreaM2 = neckAreaM2 / diffuser.freeAreaRatio;

  // Standard square neck size rounded up to 50mm
  const neckSideMm = Math.max(150, Math.ceil((Math.sqrt(neckAreaM2) * 1000) / 50) * 50);
  const faceSideMm = neckSideMm + 150;
  const actualFaceVelMs = flowPerDiffuserM3s / ((neckSideMm / 1000) ** 2);

  return {
    space,
    area,
    height,
    volume,
    people,
    achSelected,
    flowByAchM3h,
    flowByOccupancyM3h,
    designFlowM3h,
    designFlowLs,
    effectiveAch: volume > 0 ? designFlowM3h / volume : 0,
    governingMethod,
    diffuser: {
      preset: diffuser,
      qty: diffuserQty,
      flowPerDiffuserM3h,
      neckAreaM2,
      grossAreaM2,
      neckSideMm,
      faceSideMm,
      actualFaceVelMs,
    },
  };
}

/**
 * Fan Affinity Laws:
 *   Q2/Q1 = N2/N1
 *   P2/P1 = (N2/N1)^2
 *   kW2/kW1 = (N2/N1)^3
 */
export function calculateAffinityLaws({ q1, p1, kw1, n1, n2 }) {
  const ratio = Math.max(0.05, Number(n2) || 0) / Math.max(1, Number(n1) || 1);
  return {
    ratio,
    q2: q1 * ratio,
    p2: p1 * ratio * ratio,
    kw2: kw1 * ratio * ratio * ratio,
  };
}
