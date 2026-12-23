import {
  AIR_STATE_PRESETS,
  calculateAirProperties,
  humidityRatioFromPw,
  satVaporPressurePa,
} from '../calc/psychrometrics.js';
import { renderAhuPauInputsHtml, renderAhuPauResultsHtml } from './ahuPauSection.js';
import { FACTORS, cToF, fmt, formatTemp } from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/**
 * Compact interactive SVG Psychrometric Chart (0..45°C DB, 0..35 g/kg W)
 */
function renderPsychroChartSvg(res, sys) {
  const vbW = 300;
  const vbH = 186;
  const padL = 28;
  const padR = 26;
  const padT = 14;
  const padB = 26;
  const plotW = vbW - padL - padR;
  const plotH = vbH - padT - padB;

  const dbMin = 0;
  const dbMax = 45;
  const wMax = 32; // g/kg

  const xOf = (db) => padL + ((Math.min(dbMax, Math.max(dbMin, db)) - dbMin) / (dbMax - dbMin)) * plotW;
  const yOf = (wG) => padT + plotH - (Math.min(wMax, Math.max(0, wG)) / wMax) * plotH;
  const pPa = res.pressureKpa * 1000;

  const rhCurvePath = (rh) => {
    const pts = [];
    for (let t = dbMin; t <= dbMax; t += 1.5) {
      const wG = humidityRatioFromPw((rh / 100) * satVaporPressurePa(t), pPa) * 1000;
      if (wG > wMax * 1.05) {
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

  // Comfort zone polygon (22–26°C, 40–65% RH)
  const czPts = [
    [22, humidityRatioFromPw(0.40 * satVaporPressurePa(22), pPa) * 1000],
    [26, humidityRatioFromPw(0.40 * satVaporPressurePa(26), pPa) * 1000],
    [26, humidityRatioFromPw(0.65 * satVaporPressurePa(26), pPa) * 1000],
    [22, humidityRatioFromPw(0.65 * satVaporPressurePa(22), pPa) * 1000],
  ].map(([t, w]) => `${xOf(t).toFixed(1)},${yOf(w).toFixed(1)}`).join(' ');

  const px = xOf(res.dbC);
  const py = yOf(res.wGKg);
  const dbTicks = [0, 10, 20, 30, 40];
  const wTicks = [0, 8, 16, 24, 32];

  return `
    <svg viewBox="0 0 ${vbW} ${vbH}" style="max-width:100%;height:auto" role="img" aria-label="Giản đồ không khí ẩm Psychrometric">
      <!-- Plot frame -->
      <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="var(--bg-surface)" stroke="var(--border-hairline)" stroke-width="1"/>

      <!-- Grid lines -->
      ${dbTicks.map((t) => `
        <line x1="${xOf(t)}" y1="${padT}" x2="${xOf(t)}" y2="${padT + plotH}" stroke="var(--border-hairline)" stroke-width="0.6"/>
        <text x="${xOf(t)}" y="${padT + plotH + 12}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" fill="var(--ink-muted)">${sys === 'IP' ? `${Math.round(cToF(t))}°` : `${t}°`}</text>
      `).join('')}
      ${wTicks.map((w) => `
        <line x1="${padL}" y1="${yOf(w)}" x2="${padL + plotW}" y2="${yOf(w)}" stroke="var(--border-hairline)" stroke-width="0.6"/>
        <text x="${padL + plotW + 4}" y="${yOf(w) + 3}" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="7.5" fill="var(--ink-muted)">${w}</text>
      `).join('')}

      <!-- Comfort zone -->
      <polygon points="${czPts}" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1" stroke-opacity="0.7"/>

      <!-- RH curves -->
      <path d="${rhCurvePath(20)}" fill="none" stroke="var(--border-strong)" stroke-width="0.8" stroke-dasharray="3 2"/>
      <path d="${rhCurvePath(40)}" fill="none" stroke="var(--border-strong)" stroke-width="0.8" stroke-dasharray="3 2"/>
      <path d="${rhCurvePath(60)}" fill="none" stroke="var(--border-strong)" stroke-width="0.8" stroke-dasharray="3 2"/>
      <path d="${rhCurvePath(80)}" fill="none" stroke="var(--border-strong)" stroke-width="0.8" stroke-dasharray="3 2"/>
      <path d="${rhCurvePath(100)}" fill="none" stroke="var(--accent)" stroke-width="1.8"/>

      <!-- Active state point crosshairs -->
      <line x1="${px}" y1="${py}" x2="${px}" y2="${padT + plotH}" stroke="var(--heat)" stroke-width="1" stroke-dasharray="3 2"/>
      <line x1="${px}" y1="${py}" x2="${padL + plotW}" y2="${py}" stroke="var(--heat)" stroke-width="1" stroke-dasharray="3 2"/>
      <circle cx="${px}" cy="${py}" r="5.5" fill="var(--heat)" stroke="var(--bg-surface)" stroke-width="2"/>

      <!-- Axis labels -->
      <text x="${padL + plotW / 2}" y="${vbH - 3}" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8.2" font-weight="600" fill="var(--ink-secondary)">Nhiệt độ bầu khô DB (${sys === 'IP' ? '°F' : '°C'})</text>
      <text x="10" y="${padT + plotH / 2}" text-anchor="middle" transform="rotate(-90 10 ${padT + plotH / 2})" font-family="Be Vietnam Pro, sans-serif" font-size="7.8" font-weight="600" fill="var(--ink-secondary)">100% RH</text>
      <text x="${padL + plotW}" y="${padT - 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="7.5" fill="var(--ink-muted)">W (g/kg)</text>
    </svg>
  `;
}

export function renderAirResultsHtml(state) {
  const sys = state.unitSystem;
  const res = calculateAirProperties(state.air);

  const db = formatTemp(res.dbC, sys);
  const wb = formatTemp(res.wbC, sys);
  const dp = formatTemp(res.dpC, sys);
  const enthVal = sys === 'IP' ? fmt(res.enthalpyBtuLb, 2) : fmt(res.enthalpyKjKg, 2);
  const enthUnit = sys === 'IP' ? 'BTU/lb' : 'kJ/kg';
  const wVal = sys === 'IP' ? fmt(res.wGrLb, 1) : fmt(res.wGKg, 2);
  const wUnit = sys === 'IP' ? 'gr/lb' : 'g/kg';
  const rhoVal = sys === 'IP' ? fmt(res.densityKgM3 * 0.062428, 4) : fmt(res.densityKgM3, 3);
  const rhoUnit = sys === 'IP' ? 'lb/ft³' : 'kg/m³';
  const vVal = sys === 'IP' ? fmt(res.specificVolM3Kg * 16.0185, 2) : fmt(res.specificVolM3Kg, 3);
  const vUnit = sys === 'IP' ? 'ft³/lb' : 'm³/kg';

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Enthalpy không khí ẩm (h)</div>
          <div class="result-primary">
            <span class="result-value">${enthVal}</span>
            <span class="result-unit">${enthUnit}</span>
          </div>
          <div class="result-alt">DB ${db.value}${db.unit} · RH ${fmt(res.rhPct, 1)}% · W ${wVal} ${wUnit}</div>
        </div>
        <span class="status-chip ${res.comfort.level}">${escapeHtml(res.comfort.label)}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Bầu ướt (WB)</div>
          <div class="kpi-val">${wb.value}<small>${wb.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Điểm sương (DP)</div>
          <div class="kpi-val">${dp.value}<small>${dp.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Độ ẩm (RH)</div>
          <div class="kpi-val">${fmt(res.rhPct, 1)}<small>%</small></div>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Khối lượng riêng ρ</div>
          <div class="kpi-val">${rhoVal}<small>${rhoUnit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Thể tích riêng v</div>
          <div class="kpi-val">${vVal}<small>${vUnit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Ẩm tuyệt đối</div>
          <div class="kpi-val">${fmt(res.absHumidityGm3, 2)}<small>g/m³</small></div>
        </div>
      </div>

      <div class="diagram-box">
        ${renderPsychroChartSvg(res, sys)}
      </div>

      <div class="callout ${res.comfort.level === 'ok' ? '' : 'warn'}">
        <div class="callout-title">${escapeHtml(res.comfort.label)} · p = ${fmt(res.pressureKpa, 2)} kPa</div>
        <div class="callout-note">${escapeHtml(res.comfort.note)}</div>
      </div>
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">Bảng thông số đầy đủ (ASHRAE)</span>
      </div>
      <div class="breakdown-list">
        <div class="breakdown-row">
          <span class="breakdown-name">Nhiệt độ bầu khô (DB)</span>
          <span class="breakdown-val">${db.value} ${db.unit}</span>
        </div>
        <div class="breakdown-row">
          <span class="breakdown-name">Nhiệt độ bầu ướt (WB)</span>
          <span class="breakdown-val">${wb.value} ${wb.unit}</span>
        </div>
        <div class="breakdown-row">
          <span class="breakdown-name">Nhiệt độ điểm sương (DP)</span>
          <span class="breakdown-val">${dp.value} ${dp.unit}</span>
        </div>
        <div class="breakdown-row">
          <span class="breakdown-name">Hàm ẩm (W / Moisture Content)</span>
          <span class="breakdown-val">${wVal} ${wUnit}</span>
        </div>
        <div class="breakdown-row">
          <span class="breakdown-name">Áp suất hơi riêng phần (p<sub>w</sub>)</span>
          <span class="breakdown-val">${fmt(res.pwKpa, 3)} kPa</span>
        </div>
        <div class="breakdown-row">
          <span class="breakdown-name">Áp suất hơi bão hòa (p<sub>ws</sub>)</span>
          <span class="breakdown-val">${fmt(res.pwsKpa, 3)} kPa</span>
        </div>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary btn-block" data-action="save-air">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu điểm trạng thái vào hồ sơ
      </button>
    </div>
  `;
}

export function renderAirView(state) {
  const a = state.air;
  const subTab = state.ahuPau?.subTab || 'point';
  const sys = state.unitSystem;

  const subToggle = `
    <div class="seg-control mb-12" style="margin-bottom:12px" role="tablist" aria-label="Chế độ tra không khí">
      <button type="button" class="seg-btn ${subTab === 'point' ? 'active' : ''}" data-set-air-subtab="point">Tra 1 điểm</button>
      <button type="button" class="seg-btn ${subTab === 'ahu' ? 'active' : ''}" data-set-air-subtab="ahu">Thiết kế AHU / PAU</button>
    </div>
  `;

  if (subTab === 'ahu') {
    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Đồ thị không khí · AHU / PAU</h1>
          <p class="page-desc">Tính chu trình hòa trộn, làm lạnh, tách ẩm, sưởi &amp; tạo ẩm (ASHRAE I-d)</p>
        </div>
      </div>
      ${subToggle}
      <div class="calc-grid">
        <div>${renderAhuPauInputsHtml(state)}</div>
        <div class="sticky-col" data-role="results">${renderAhuPauResultsHtml(state)}</div>
      </div>
    `;
  }

  const dbVal = sys === 'IP' ? +cToF(a.dbC).toFixed(1) : a.dbC;
  const wbVal = sys === 'IP' ? +cToF(a.wbC).toFixed(1) : a.wbC;
  const dpVal = sys === 'IP' ? +cToF(a.dpC).toFixed(1) : a.dpC;
  const tUnit = sys === 'IP' ? '°F' : '°C';

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tra thông số không khí</h1>
        <p class="page-desc">Giản đồ I-d / Psychrometrics (DB, WB, DP, RH, W, Enthalpy, ρ) chuẩn ASHRAE</p>
      </div>
    </div>
    ${subToggle}
    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Điểm trạng thái mẫu</span>
          </div>
          <div class="chip-row" role="group" aria-label="Điểm trạng thái không khí mẫu">
            ${AIR_STATE_PRESETS.map((p) => `
              <button type="button" class="chip" data-preset-air="${p.id}">
                ${escapeHtml(p.label)}
              </button>
            `).join('')}
          </div>

          <div class="seg-control mt-12" role="tablist" aria-label="Cặp thông số đầu vào">
            <button type="button" class="seg-btn ${a.mode === 'rh' ? 'active' : ''}" data-set-air-mode="rh">DB + RH</button>
            <button type="button" class="seg-btn ${a.mode === 'wb' ? 'active' : ''}" data-set-air-mode="wb">DB + WB</button>
            <button type="button" class="seg-btn ${a.mode === 'dp' ? 'active' : ''}" data-set-air-mode="dp">DB + DP</button>
          </div>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên điểm trạng thái</span>
              <div class="input-wrap">
                <input type="text" data-bind="air.label" value="${escapeHtml(a.label)}" placeholder="VD: Không khí ngoài trời TP.HCM" />
              </div>
            </label>

            <label class="field span-2">
              <span class="field-label">Nhiệt độ bầu khô (DB) <span class="hint" data-label="air.dbC">${dbVal} ${tUnit}</span></span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" data-bind="air.dbC" data-unit="temp" value="${dbVal}" />
                <span class="input-suffix">${tUnit}</span>
              </div>
              <input class="slider" type="range" min="${sys === 'IP' ? 32 : 0}" max="${sys === 'IP' ? 113 : 45}" step="0.5" data-bind="air.dbC" data-unit="temp" value="${Math.min(sys === 'IP' ? 113 : 45, Math.max(sys === 'IP' ? 32 : 0, dbVal))}" />
            </label>

            ${a.mode === 'rh' ? `
              <label class="field span-2">
                <span class="field-label">Độ ẩm tương đối (RH) <span class="hint" data-label="air.rh">${a.rh}%</span></span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="1" min="1" max="100" data-bind="air.rh" value="${a.rh}" />
                  <span class="input-suffix">%RH</span>
                </div>
                <input class="slider" type="range" min="5" max="100" step="1" data-bind="air.rh" value="${a.rh}" />
              </label>
            ` : a.mode === 'wb' ? `
              <label class="field span-2">
                <span class="field-label">Nhiệt độ bầu ướt (WB ≤ DB) <span class="hint" data-label="air.wbC">${wbVal} ${tUnit}</span></span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.5" data-bind="air.wbC" data-unit="temp" value="${wbVal}" />
                  <span class="input-suffix">${tUnit}</span>
                </div>
                <input class="slider" type="range" min="${sys === 'IP' ? 20 : -5}" max="${sys === 'IP' ? 104 : 40}" step="0.5" data-bind="air.wbC" data-unit="temp" value="${wbVal}" />
              </label>
            ` : `
              <label class="field span-2">
                <span class="field-label">Nhiệt độ điểm sương (DP ≤ DB) <span class="hint" data-label="air.dpC">${dpVal} ${tUnit}</span></span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.5" data-bind="air.dpC" data-unit="temp" value="${dpVal}" />
                  <span class="input-suffix">${tUnit}</span>
                </div>
                <input class="slider" type="range" min="${sys === 'IP' ? 20 : -5}" max="${sys === 'IP' ? 104 : 40}" step="0.5" data-bind="air.dpC" data-unit="temp" value="${dpVal}" />
              </label>
            `}

            <label class="field span-2">
              <span class="field-label">Áp suất khí quyển <span class="hint">101.325 kPa = mực nước biển</span></span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="70" max="105" data-bind="air.pressureKpa" value="${a.pressureKpa}" />
                <span class="input-suffix">kPa</span>
              </div>
            </label>
          </div>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderAirResultsHtml(state)}
      </div>
    </div>
  `;
}
