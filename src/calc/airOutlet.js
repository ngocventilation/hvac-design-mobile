/**
 * Air Outlet / Diffuser Selection Engine
 * Computes neck/face sizes, throw (T_0.25), pressure drop (Pa), and estimated noise (NC).
 */

export const OUTLET_TYPES = [
  { id: 'sag', label: 'Khuếch tán 4 hướng (SAG)', kind: 'square', recVelMs: 2.5, freeArea: 0.62, kThrow: 1.55, zeta: 1.65 },
  { id: 'slot', label: 'Miệng gió khe (Linear Slot)', kind: 'slot', recVelMs: 3.0, freeArea: 0.50, kThrow: 1.95, zeta: 2.10 },
  { id: 'grille', label: 'Miệng nan / Cửa thổi (Grille)', kind: 'rect', recVelMs: 2.8, freeArea: 0.72, kThrow: 2.40, zeta: 1.45 },
  { id: 'jet', label: 'Miệng gió cầu (Jet Nozzle)', kind: 'round', recVelMs: 6.5, freeArea: 0.85, kThrow: 3.80, zeta: 1.35 },
  { id: 'rag', label: 'Miệng gió hồi (RAG / Nan T)', kind: 'square', recVelMs: 2.0, freeArea: 0.75, kThrow: 0, zeta: 1.25 },
  { id: 'louver', label: 'Cửa gió ngoài trời (Louver)', kind: 'rect', recVelMs: 2.4, freeArea: 0.48, kThrow: 0, zeta: 2.85 },
];

export const ROOM_NC_LIMITS = [
  { id: 'bedroom', label: 'Phòng ngủ / Studio', maxNc: 28 },
  { id: 'office', label: 'Văn phòng / Phòng họp', maxNc: 35 },
  { id: 'retail', label: 'Nhà hàng / TTTM / Sảnh', maxNc: 40 },
  { id: 'industrial', label: 'Nhà xưởng / Bãi xe', maxNc: 50 },
];

export const STANDARD_JET_MM = [150, 200, 250, 300, 350, 400, 500];

export function calculateAirOutlet(input) {
  const outlet = OUTLET_TYPES.find((o) => o.id === input.typeId) || OUTLET_TYPES[0];
  const room = ROOM_NC_LIMITS.find((r) => r.id === input.roomId) || ROOM_NC_LIMITS[1];

  const totalFlowLs = Math.max(10, Number(input.totalFlowLs) || 320);
  const qty = Math.max(1, Math.min(100, Number(input.qty) || 4));
  const flowLs = totalFlowLs / qty;
  const flowM3h = flowLs * 3.6;
  const flowCfm = flowM3h / 1.6990108;
  const qM3s = flowLs / 1000;

  // Target neck/face velocity
  const targetVelMs = Math.max(1.2, Math.min(10, Number(input.targetVelMs) || outlet.recVelMs));
  const reqEffectiveAreaM2 = qM3s / targetVelMs;

  let sizeText = '';
  let faceText = '';
  let neckAreaM2 = reqEffectiveAreaM2;
  let actualNeckVelMs = targetVelMs;
  let actualFaceVelMs = targetVelMs * outlet.freeArea;
  let slots = 1;

  if (outlet.kind === 'round') {
    const reqDiaMm = Math.sqrt((4 * reqEffectiveAreaM2) / Math.PI) * 1000;
    const diaMm = STANDARD_JET_MM.find((d) => d >= reqDiaMm * 0.96) || STANDARD_JET_MM[STANDARD_JET_MM.length - 1];
    neckAreaM2 = (Math.PI * (diaMm / 1000) ** 2) / 4;
    actualNeckVelMs = qM3s / neckAreaM2;
    actualFaceVelMs = actualNeckVelMs;
    sizeText = `Ø${diaMm} mm`;
    faceText = `Vành ngoài Ø${diaMm + 90} mm`;
  } else if (outlet.kind === 'slot') {
    const slotCountPref = Number(input.slotCount) || 0;
    slots = slotCountPref > 0 ? slotCountPref : (flowLs <= 55 ? 1 : flowLs <= 115 ? 2 : flowLs <= 180 ? 3 : 4);
    const effWidthM = slots * 0.025; // ~25 mm slot opening each
    const lenMm = Math.max(600, Math.ceil((reqEffectiveAreaM2 / effWidthM) * 10) * 100);
    neckAreaM2 = effWidthM * (lenMm / 1000);
    actualNeckVelMs = qM3s / neckAreaM2;
    actualFaceVelMs = actualNeckVelMs * outlet.freeArea;
    sizeText = `${slots} khe × ${lenMm} mm`;
    faceText = `Phủ bì ${slots * 40 + 40} × ${lenMm + 60} mm`;
  } else if (outlet.kind === 'rect') {
    const aspect = 2.0; // W = 2*H typical wall grille / louver
    const hMm = Math.max(150, Math.ceil((Math.sqrt(reqEffectiveAreaM2 / aspect) * 1000) / 50) * 50);
    const wMm = Math.max(200, Math.ceil((hMm * aspect) / 50) * 50);
    neckAreaM2 = (wMm / 1000) * (hMm / 1000);
    actualNeckVelMs = qM3s / neckAreaM2;
    actualFaceVelMs = actualNeckVelMs * outlet.freeArea;
    sizeText = `${wMm} × ${hMm} mm`;
    faceText = `Phủ bì ${wMm + 60} × ${hMm + 60} mm`;
  } else {
    // Square diffuser (SAG / RAG)
    const neckMm = Math.max(150, Math.ceil((Math.sqrt(reqEffectiveAreaM2) * 1000) / 50) * 50);
    const faceMm = neckMm + 150;
    neckAreaM2 = (neckMm / 1000) ** 2;
    actualNeckVelMs = qM3s / neckAreaM2;
    actualFaceVelMs = actualNeckVelMs * outlet.freeArea;
    sizeText = `${neckMm} × ${neckMm} mm`;
    faceText = `Mặt ${faceMm} × ${faceMm} mm`;
  }

  // Dynamic pressure & total pressure drop
  const pvPa = 0.5 * 1.2 * actualNeckVelMs * actualNeckVelMs;
  const pressureDropPa = outlet.zeta * pvPa;

  // Approximate Throw distance (m) to terminal velocity 0.25 m/s
  const throwM = outlet.kThrow > 0
    ? outlet.kThrow * (qM3s / Math.sqrt(Math.max(0.005, neckAreaM2))) * 3.8
    : 0;

  // Empirical NC noise estimate from velocity & area (matches typical catalog curve trend)
  const ncEstimate = Math.round(
    Math.max(15, Math.min(60, 14 + 48 * Math.log10(Math.max(1, actualNeckVelMs)) + 5 * Math.log10(Math.max(0.05, neckAreaM2 / 0.1))))
  );

  let statusLevel = 'ok';
  let statusLabel = 'Đạt tiêu chuẩn';
  const notes = [];
  if (ncEstimate > room.maxNc + 4) {
    statusLevel = 'error';
    statusLabel = 'Ồn vượt ngưỡng';
    notes.push(`Độ ồn ước tính NC ${ncEstimate} vượt quá giới hạn ${room.label} (≤ NC ${room.maxNc}) — tăng số miệng gió hoặc tăng cỡ cổ.`);
  } else if (ncEstimate > room.maxNc) {
    statusLevel = 'warn';
    statusLabel = 'Cận ngưỡng ồn';
    notes.push(`NC ${ncEstimate} hơi sát giới hạn ${room.label} (≤ NC ${room.maxNc}).`);
  }
  if (pressureDropPa > 45 && outlet.id !== 'louver' && outlet.id !== 'jet') {
    if (statusLevel === 'ok') statusLevel = 'warn';
    notes.push(`Tổn thất ΔP = ${pressureDropPa.toFixed(0)} Pa hơi cao đối với miệng gió trần.`);
  }
  if (notes.length === 0) {
    notes.push(`Cổ miệng ${sizeText}, độ ồn ước tính NC ${ncEstimate} phù hợp cho ${room.label}.`);
  }

  return {
    outlet,
    room,
    totalFlowLs,
    qty,
    flowLs,
    flowM3h,
    flowCfm,
    slots,
    sizeText,
    faceText,
    neckAreaM2,
    actualNeckVelMs,
    actualFaceVelMs,
    pressureDropPa,
    throwM,
    ncEstimate,
    status: {
      level: statusLevel,
      label: statusLabel,
      note: notes.join(' '),
    },
  };
}
