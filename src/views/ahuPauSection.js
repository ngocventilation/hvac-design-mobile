import { AHU_PAU_PRESETS, calculateAhuPau } from '../calc/ahuPau.js';
import { humidityRatioFromPw, satVaporPressurePa } from '../calc/psychrometrics.js';
import { FACTORS, cToF, fmt, formatTemp } from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/**
 * Interactive SVG Psychrometric Process Chart for AHU / PAU / PAU->AHU
 * Plots RH curves (20%..100%), constant enthalpy lines (h), mixing lines (dashed),
 * coil/humidification lines (solid), and labeled state nodes (OA, H, OSA, RA, MA, SA).
 */
function renderProcessChartSvg(res, sys) {
  const vbW = 320;
  const vbH = 212;
  const padL = 24;
  const padR = 26;
  const padT = 16;
  const padB = 26;
  const plotW = vbW - padL - padR;
  const plotH = vbH - padT - padB;

  const dbMin = res.season === 'heating' ? 0 : 5;
  const dbMax = res.season === 'heating' ? 35 : 42;
  const wMax = res.season === 'heating' ? 16 : 28; // g/kg

  const xOf = (db) => padL + ((Math.min(dbMax, Math.max(dbMin, db)) - dbMin) / (dbMax - dbMin)) * plotW;
  const yOf = (wG) => padT + plotH - (Math.min(wMax, Math.max(0, wG)) / wMax) * plotH;
  const pPa = res.pressureKpa * 1000;

  const rhCurvePath = (rh) => {
    const pts = [];
    for (let t = dbMin; t <= dbMax; t += 1.2) {
      const wG = humidityRatioFromPw((rh / 100) * satVaporPressurePa(t), pPa) * 1000;
      if (wG > wMax * 1.03) {
        if (pts.length) {
          pts.push(`${xOf(t).toFixed(1)},${yOf(wMax).toFixed(1)}`);
          break;
        }
        continue;
      }
      pts.push(`${xOf(t).toFixed(1)},${yOf(wG).toFixed(1)}`);
    }
    return pts.length > 1 ? `M${pts.join(' L')}` : '';
  };

  // Subtle constant enthalpy diagonal guide lines (h = 30, 50, 70, 90 kJ/kg)
  const hLines = (res.season === 'heating' ? [20, 30, 40, 50, 60] : [30, 45, 60, 75, 90]).map((h) => {
    const pts = [];
    for (let t = dbMin; t <= dbMax; t += 2) {
      const wKg = (h - 1.006 * t) / (2501 + 1.86 * t);
      const wG = wKg * 1000;
      const wsG = humidityRatioFromPw(satVaporPressurePa(t), pPa) * 1000;
      if (wG >= 0 && wG <= Math.min(wMax, wsG)) {
        pts.push(`${xOf(t).toFixed(1)},${yOf(wG).toFixed(1)}`);
      }
    }
    return pts.length > 1 ? `<path d="M${pts.join(' L')}" fill="none" stroke="var(--border-strong)" stroke-opacity="0.38" stroke-width="0.65" stroke-dasharray="2 2"/>` : '';
  }).join('');

  const dbTicks = res.season === 'heating' ? [0, 5, 10, 15, 20, 25, 30, 35] : [5, 10, 15, 20, 25, 30, 35, 40];
  const wTicks = res.season === 'heating' ? [0, 4, 8, 12, 16] : [0, 7, 14, 21, 28];

  // Segment lines + midpoint direction dot
  const segSvg = res.segments.map((sg) => {
    const x1 = xOf(sg.from.dbC);
    const y1 = yOf(sg.from.wGKg);
    const x2 = xOf(sg.to.dbC);
    const y2 = yOf(sg.to.wGKg);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${sg.color}" stroke-width="${sg.dashed ? '1.6' : '2.4'}" ${sg.dashed ? 'stroke-dasharray="4 3"' : ''} stroke-linecap="round"/>`;
  }).join('');

  // State point pills (smart offset to avoid clipping)
  const nodesSvg = res.states.map((st) => {
    const cx = xOf(st.s.dbC);
    const cy = yOf(st.s.wGKg);
    const isSupply = st.code === 'SA' || (res.systemMode === 'pau' && st.code === 'OSA');
    const dyLabel = (st.code === 'H' || st.code === 'SA') ? 14 : -9;
    const labelX = Math.max(padL + 14, Math.min(padL + plotW - 14, cx));
    const labelY = Math.max(padT + 10, Math.min(padT + plotH - 4, cy + dyLabel));
    return `
      ${isSupply ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7.5" fill="${st.color}" fill-opacity="0.18"/>` : ''}
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.8" fill="${st.color}" stroke="var(--bg-surface)" stroke-width="1.4"/>
      <rect x="${(labelX - 13).toFixed(1)}" y="${(labelY - 6.5).toFixed(1)}" width="26" height="11" rx="3" fill="var(--bg-surface)" stroke="${st.color}" stroke-width="0.9"/>
      <text x="${labelX.toFixed(1)}" y="${(labelY + 1.8).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.8" font-weight="700" fill="${st.color}">${st.code}</text>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${vbW} ${vbH}" style="max-width:100%;height:auto" role="img" aria-label="Đồ thị nhiệt ẩm Psychrometric chu trình AHU / PAU">
      <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="var(--bg-surface)" stroke="var(--border-hairline)" stroke-width="1"/>
      ${dbTicks.map((t) => `
        <line x1="${xOf(t)}" y1="${padT}" x2="${xOf(t)}" y2="${padT + plotH}" stroke="var(--border-hairline)" stroke-width="0.55"/>
        <text x="${xOf(t)}" y="${padT + plotH + 11}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.2" fill="var(--ink-muted)">${sys === 'IP' ? `${Math.round(cToF(t))}°` : `${t}°`}</text>
      `).join('')}
      ${wTicks.map((w) => `
        <line x1="${padL}" y1="${yOf(w)}" x2="${padL + plotW}" y2="${yOf(w)}" stroke="var(--border-hairline)" stroke-width="0.55"/>
        <text x="${padL + plotW + 3}" y="${yOf(w) + 2.5}" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="7" fill="var(--ink-muted)">${w}</text>
      `).join('')}
      ${hLines}
      <path d="${rhCurvePath(20)}" fill="none" stroke="var(--border-strong)" stroke-width="0.65" stroke-opacity="0.7"/>
      <path d="${rhCurvePath(40)}" fill="none" stroke="var(--border-strong)" stroke-width="0.65" stroke-opacity="0.7"/>
      <path d="${rhCurvePath(60)}" fill="none" stroke="var(--border-strong)" stroke-width="0.65" stroke-opacity="0.7"/>
      <path d="${rhCurvePath(80)}" fill="none" stroke="var(--border-strong)" stroke-width="0.65" stroke-opacity="0.7"/>
      <path d="${rhCurvePath(100)}" fill="none" stroke="var(--accent)" stroke-width="1.6"/>
      ${segSvg}
      ${nodesSvg}
      <text x="${padL + plotW / 2}" y="${vbH - 3}" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="7.8" font-weight="600" fill="var(--ink-secondary)">Nhiệt độ bầu khô DB (${sys === 'IP' ? '°F' : '°C'})</text>
      <text x="${padL + plotW}" y="${padT - 5}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="7" fill="var(--ink-muted)">W (g/kg)</text>
      <text x="${padL}" y="${padT - 5}" text-anchor="start" font-family="Be Vietnam Pro, sans-serif" font-size="6.8" font-weight="600" fill="var(--ink-muted)">--- Hòa trộn / h · — Coil xử lý</text>
    </svg>
  `;
}

export function renderAhuPauResultsHtml(state) {
  const sys = state.unitSystem;
  const res = calculateAhuPau(state.ahuPau);
  const isHeat = res.season === 'heating';
  const loadLabel = isHeat ? 'Tổng công suất sưởi' : 'Tổng tải lạnh (PAU + AHU)';
  const moistLabel = isHeat ? 'Tạo ẩm yêu cầu' : 'Nước ngưng tách ẩm';
  const moistVal = isHeat ? res.totalHumidifyKgH : res.totalCondensateKgH;
  const supT = formatTemp(res.finalSupplyState.dbC, sys);

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">${loadLabel}</div>
          <div class="result-primary">
            <span class="result-value" style="color:${isHeat ? 'var(--heat)' : 'var(--accent-text)'}">${fmt(res.totalLoadKw, 2)}</span>
            <span class="result-unit">kW</span>
          </div>
          <div class="result-alt">${fmt(res.totalLoadRt, 2)} RT · ${fmt(res.oaRatioPct, 1)}% gió tươi OA · Gió hồi ${fmt(res.returnFlowM3h / 3.6, 0)} L/s</div>
        </div>
        <span class="status-chip ${isHeat ? 'warn' : 'ok'}">${isHeat ? 'Mùa đông' : 'Mùa hè'}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Gió cấp ${res.systemMode === 'pau' ? 'OSA' : 'SA'}</div>
          <div class="kpi-val">${supT.value}<small>${supT.unit}</small></div>
          <div class="kpi-label" style="margin-top:1px">${fmt(res.finalSupplyState.rhPct, 1)}% RH</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">${moistLabel}</div>
          <div class="kpi-val">${fmt(moistVal, 2)}<small>kg/h</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Hàm ẩm cấp W</div>
          <div class="kpi-val">${fmt(res.finalSupplyState.wGKg, 2)}<small>g/kg</small></div>
        </div>
      </div>

      <div class="diagram-box">
        ${renderProcessChartSvg(res, sys)}
      </div>
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">Công suất theo thiết bị</span>
        <span class="card-subtitle">ΔT nước = ${res.waterDeltaTC}°C</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Máy</th>
              <th>Gió (L/s)</th>
              <th>${isHeat ? 'Sưởi' : 'Lạnh'} (kW)</th>
              <th>${isHeat ? 'Tạo ẩm' : 'Ngưng'} (kg/h)</th>
              <th>Nước (L/ph)</th>
            </tr>
          </thead>
          <tbody>
            ${res.equipment.map((eq) => `
              <tr>
                <td><strong>${escapeHtml(eq.name)}</strong></td>
                <td class="mono">${fmt(eq.flowM3h / 3.6, 0)}</td>
                <td class="mono"><strong>${fmt(eq.loadKw, 2)}</strong></td>
                <td class="mono">${fmt(eq.moistureKgH, 2)}</td>
                <td class="mono">${fmt(eq.waterLpm, 1)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">Bảng trạng thái không khí</span>
        <span class="card-subtitle">Cuộn ngang xem đủ cột</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Điểm</th>
              <th>DB (°C)</th>
              <th>WB (°C)</th>
              <th>DP (°C)</th>
              <th>RH (%)</th>
              <th>W (g/kg)</th>
              <th>h (kJ/kg)</th>
              <th>Gió (L/s)</th>
            </tr>
          </thead>
          <tbody>
            ${res.states.map((st) => `
              <tr>
                <td><span class="entry-tag" style="margin:0;background:color-mix(in srgb, ${st.color} 15%, transparent);color:${st.color}">${st.code}</span> ${escapeHtml(st.name)}</td>
                <td class="mono">${fmt(st.s.dbC, 1)}</td>
                <td class="mono">${fmt(st.s.wbC, 1)}</td>
                <td class="mono">${fmt(st.s.dpC, 1)}</td>
                <td class="mono">${fmt(st.s.rhPct, 1)}</td>
                <td class="mono">${fmt(st.s.wGKg, 2)}</td>
                <td class="mono">${fmt(st.s.enthalpyKjKg, 1)}</td>
                <td class="mono">${fmt(st.flowM3h / 3.6, 0)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary btn-block" data-action="save-ahu-pau">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu chu trình AHU / PAU vào hồ sơ
      </button>
    </div>
  `;
}

export function renderAhuPauInputsHtml(state) {
  const ap = state.ahuPau;
  const freshLs = Math.round(ap.freshFlowM3h * FACTORS.M3H_TO_LS);
  const supplyLs = Math.round(ap.supplyFlowM3h * FACTORS.M3H_TO_LS);

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">Ca tính mẫu nhanh</span>
      </div>
      <div class="chip-row" role="group" aria-label="Ca tính mẫu AHU/PAU">
        ${AHU_PAU_PRESETS.map((pr) => `
          <button type="button" class="chip" data-preset-ahu="${pr.id}">
            ${escapeHtml(pr.label)}
          </button>
        `).join('')}
      </div>

      <div class="seg-control mt-12" role="tablist" aria-label="Sơ đồ hệ thống">
        <button type="button" class="seg-btn ${ap.systemMode === 'ahu' ? 'active' : ''}" data-set-ahu-sys="ahu">AHU</button>
        <button type="button" class="seg-btn ${ap.systemMode === 'pau' ? 'active' : ''}" data-set-ahu-sys="pau">PAU</button>
        <button type="button" class="seg-btn ${ap.systemMode === 'pau_ahu' ? 'active' : ''}" data-set-ahu-sys="pau_ahu">PAU → AHU</button>
      </div>

      <div class="field-grid mt-12">
        <label class="field span-2">
          <span class="field-label">Tên hệ thống / Khu vực</span>
          <div class="input-wrap">
            <input type="text" data-bind="ahuPau.name" value="${escapeHtml(ap.name)}" />
          </div>
        </label>

        <label class="field">
          <span class="field-label">Chế độ xử lý</span>
          <div class="input-wrap">
            <select data-bind="ahuPau.season" data-action-change="rerender">
              <option value="cooling" ${ap.season === 'cooling' ? 'selected' : ''}>Mùa hè (Làm lạnh)</option>
              <option value="heating" ${ap.season === 'heating' ? 'selected' : ''}>Mùa đông (Sưởi &amp; ẩm)</option>
            </select>
          </div>
        </label>

        <label class="field">
          <span class="field-label">ΔT nước lạnh/nóng</span>
          <div class="input-wrap">
            <input type="number" inputmode="decimal" step="0.5" min="2" max="15" data-bind="ahuPau.waterDeltaTC" value="${ap.waterDeltaTC}" />
            <span class="input-suffix">°C</span>
          </div>
        </label>

        <label class="field">
          <span class="field-label">Ngoài trời OA (DB)</span>
          <div class="input-wrap">
            <input type="number" inputmode="decimal" step="0.5" data-bind="ahuPau.oaDbC" value="${ap.oaDbC}" />
            <span class="input-suffix">°C</span>
          </div>
        </label>

        <label class="field">
          <span class="field-label">Ngoài trời OA (RH)</span>
          <div class="input-wrap">
            <input type="number" inputmode="numeric" step="1" min="5" max="100" data-bind="ahuPau.oaRh" value="${ap.oaRh}" />
            <span class="input-suffix">%RH</span>
          </div>
        </label>

        ${ap.systemMode !== 'pau' ? `
          <label class="field">
            <span class="field-label">Trong phòng RA (DB)</span>
            <div class="input-wrap">
              <input type="number" inputmode="decimal" step="0.5" data-bind="ahuPau.raDbC" value="${ap.raDbC}" />
              <span class="input-suffix">°C</span>
            </div>
          </label>

          <label class="field">
            <span class="field-label">Trong phòng RA (RH)</span>
            <div class="input-wrap">
              <input type="number" inputmode="numeric" step="1" min="10" max="90" data-bind="ahuPau.raRh" value="${ap.raRh}" />
              <span class="input-suffix">%RH</span>
            </div>
          </label>

          <label class="field">
            <span class="field-label">${ap.season === 'heating' ? 'Tải sưởi phòng' : 'Nhiệt hiện phòng (SH)'}</span>
            <div class="input-wrap">
              <input type="number" inputmode="decimal" step="1" min="0" data-bind="ahuPau.roomSensibleKw" value="${ap.roomSensibleKw}" />
              <span class="input-suffix">kW</span>
            </div>
          </label>

          <label class="field">
            <span class="field-label">Nhiệt ẩn phòng (LH)</span>
            <div class="input-wrap">
              <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="ahuPau.roomLatentKw" value="${ap.roomLatentKw}" />
              <span class="input-suffix">kW</span>
            </div>
          </label>
        ` : ''}

        <label class="field">
          <span class="field-label">Gió tươi OA <span class="hint" data-label="ahuPau.freshFlowM3h">${fmt(ap.freshFlowM3h, 0)} m³/h</span></span>
          <div class="input-wrap">
            <input type="number" inputmode="decimal" step="50" min="30" data-bind="ahuPau.freshFlowM3h" data-unit="airflow_ls_always" value="${freshLs}" />
            <span class="input-suffix">L/s</span>
          </div>
        </label>

        ${ap.systemMode !== 'pau' ? `
          <label class="field">
            <span class="field-label">Gió cấp SA <span class="hint" data-label="ahuPau.supplyFlowM3h">${fmt(ap.supplyFlowM3h, 0)} m³/h</span></span>
            <div class="input-wrap">
              <input type="number" inputmode="decimal" step="100" min="50" data-bind="ahuPau.supplyFlowM3h" data-unit="airflow_ls_always" value="${supplyLs}" />
              <span class="input-suffix">L/s</span>
            </div>
          </label>
        ` : ''}

        ${ap.systemMode !== 'ahu' ? `
          <label class="field">
            <span class="field-label">Nhiệt độ ra PAU (OSA)</span>
            <div class="input-wrap">
              <input type="number" inputmode="decimal" step="0.5" min="8" max="28" data-bind="ahuPau.pauTargetDbC" value="${ap.pauTargetDbC}" />
              <span class="input-suffix">°C</span>
            </div>
          </label>

          <label class="field">
            <span class="field-label">Độ ẩm ra PAU (OSA)</span>
            <div class="input-wrap">
              <select data-bind="ahuPau.pauTargetMode" data-action-change="rerender">
                <option value="rh90" ${ap.pauTargetMode === 'rh90' ? 'selected' : ''}>Bão hòa ~90% RH</option>
                <option value="roomW" ${ap.pauTargetMode === 'roomW' ? 'selected' : ''}>Bằng hàm ẩm W phòng</option>
              </select>
            </div>
          </label>
        ` : ''}
      </div>
    </div>
  `;
}
