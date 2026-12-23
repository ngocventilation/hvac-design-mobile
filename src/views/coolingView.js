import {
  CLIMATE_ZONES_VN,
  ORIENTATION_SHGF,
  ROOF_TYPES,
  SHADING_FACTORS,
  SPACE_PRESETS,
  calculateCoolingLoad,
} from '../calc/coolingLoad.js';
import {
  FACTORS,
  fmt,
  formatAirflow,
  formatArea,
  formatPower,
  formatTemp,
} from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderCoolingResultsHtml(state) {
  const sys = state.unitSystem;
  const res = calculateCoolingLoad(state.cooling);
  const pwr = formatPower(res.totalKw, sys);
  const flow = formatAirflow(res.supplyAirM3h, sys);
  const fresh = formatAirflow(res.freshAirM3h, sys);
  const sens = formatPower(res.sensibleKw, sys);
  const lat = formatPower(res.latentKw, sys);

  const totalW = Math.max(1, res.totalKw * 1000);
  const segments = [
    { label: 'Vỏ bao che (tường, kính, mái)', val: res.breakdown.envelopeW, color: '#d97706' },
    { label: 'Thiết bị & máy móc', val: res.breakdown.equipmentW, color: '#0d6e8a' },
    { label: 'Chiếu sáng', val: res.breakdown.lightingW, color: '#eab308' },
    { label: 'Người (nhiệt hiện + ẩn)', val: res.breakdown.occupantsSensibleW + res.breakdown.occupantsLatentW, color: '#c2410c' },
    { label: 'Gió tươi (nhiệt hiện + ẩn)', val: res.breakdown.freshSensibleW + res.breakdown.freshLatentW, color: '#0f766e' },
    { label: `Hệ số dự phòng (${state.cooling.safetyFactorPct}%)`, val: res.breakdown.safetyW, color: '#64748b' },
  ].filter((s) => s.val > 0);

  const intensityDisplay = sys === 'IP'
    ? `${fmt((res.loadIntensityWm2 * FACTORS.W_TO_BTU_H) / FACTORS.M2_TO_FT2, 1)} <small>BTU/h·ft²</small>`
    : `${fmt(res.loadIntensityWm2, 0)} <small>W/m²</small>`;

  const shrPct = fmt(res.shr * 100, 0);

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Tổng tải lạnh thiết kế</div>
          <div class="result-primary">
            <span class="result-value">${pwr.value}</span>
            <span class="result-unit">${pwr.unit}</span>
          </div>
          <div class="result-alt">${pwr.alt} · ${fmt(res.rt, 2)} RT · SHR ${fmt(res.shr, 2)} (${shrPct}%)</div>
        </div>
        <span class="status-chip ok">${icons.check.replace('<svg', '<svg width="13" height="13"')} TCVN 5687</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Lưu lượng gió cấp</div>
          <div class="kpi-val">${flow.value}<small>${flow.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Gió tươi yêu cầu</div>
          <div class="kpi-val">${fresh.value}<small>${fresh.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Mật độ tải</div>
          <div class="kpi-val">${intensityDisplay}</div>
        </div>
      </div>

      <div class="kpi-strip cols-2">
        <div class="kpi-item">
          <div class="kpi-label">Nhiệt hiện (Sensible)</div>
          <div class="kpi-val">${sens.value}<small>${sens.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Nhiệt ẩm (Latent)</div>
          <div class="kpi-val">${lat.value}<small>${lat.unit}</small></div>
        </div>
      </div>

      <div class="callout">
        <div class="callout-title">Đề xuất chọn thiết bị</div>
        <div class="callout-body">${escapeHtml(res.recommendation.systemType)}</div>
        <div class="callout-note">${escapeHtml(res.recommendation.units)} — ${escapeHtml(res.recommendation.note)}</div>
      </div>
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">Cơ cấu phụ tải nhiệt</span>
        <span class="card-subtitle mono">${formatArea(res.area, sys).value} ${formatArea(res.area, sys).unit} · ACH ${fmt(res.achievedAch, 1)}</span>
      </div>

      <div class="stacked-bar" aria-label="Phân bổ phụ tải nhiệt">
        ${segments.map((s) => `<div class="bar-seg" style="width:${(s.val / totalW) * 100}%;background:${s.color}" title="${escapeHtml(s.label)}"></div>`).join('')}
      </div>

      <div class="breakdown-list">
        ${segments.map((s) => {
          const itemPwr = formatPower(s.val / 1000, sys);
          const pct = (s.val / totalW) * 100;
          return `
            <div class="breakdown-row">
              <span class="breakdown-name"><span class="dot" style="background:${s.color}"></span>${escapeHtml(s.label)}</span>
              <span class="breakdown-val">${itemPwr.value} ${itemPwr.unit}<span class="breakdown-pct">${fmt(pct, 0)}%</span></span>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary" style="flex:1" data-action="save-cooling">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu vào hồ sơ
      </button>
      <button type="button" class="btn btn-secondary" style="flex:1" data-action="send-to-duct">
        Tính ống gió ${icons.arrowRight.replace('<svg', '<svg width="16" height="16"')}
      </button>
    </div>
  `;
}

export function renderCoolingView(state) {
  const c = state.cooling;
  const sys = state.unitSystem;
  const areaVal = sys === 'IP' ? +(c.area * FACTORS.M2_TO_FT2).toFixed(1) : c.area;
  const heightVal = sys === 'IP' ? +(c.height * FACTORS.M_TO_FT).toFixed(1) : c.height;
  const glassVal = sys === 'IP' ? +(c.glassArea * FACTORS.M2_TO_FT2).toFixed(1) : c.glassArea;
  const wallVal = sys === 'IP' ? +(c.exposedWallArea * FACTORS.M2_TO_FT2).toFixed(1) : c.exposedWallArea;
  const outT = formatTemp(c.outdoorDB, sys);
  const inT = formatTemp(c.indoorDB, sys);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tính tải lạnh</h1>
        <p class="page-desc">Ước tính nhiệt hiện, nhiệt ẩn, gió tươi & chọn máy lạnh theo TCVN 5687 / ASHRAE</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Loại không gian</span>
            <span class="card-subtitle">Tự động điền mật độ tải chuẩn</span>
          </div>
          <div class="chip-row" role="group" aria-label="Loại không gian">
            ${SPACE_PRESETS.map((p) => `
              <button type="button" class="chip ${c.spaceType === p.id ? 'active' : ''}" data-preset-space="${p.id}">
                ${escapeHtml(p.label)}
              </button>
            `).join('')}
          </div>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên phòng / Khu vực</span>
              <div class="input-wrap">
                <input type="text" data-bind="cooling.roomName" value="${escapeHtml(c.roomName)}" placeholder="VD: Phòng họp tầng 2" />
              </div>
            </label>

            <label class="field">
              <span class="field-label">Diện tích sàn</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="1" min="1" data-bind="cooling.area" data-unit="area" value="${areaVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'ft²' : 'm²'}</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Chiều cao trần</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.1" min="2" max="15" data-bind="cooling.height" data-unit="length" value="${heightVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'ft' : 'm'}</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Số người sử dụng</span>
              <div class="input-wrap">
                <input type="number" inputmode="numeric" step="1" min="0" data-bind="cooling.occupants" value="${c.occupants}" />
                <span class="input-suffix">người</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Vùng khí hậu VN</span>
              <div class="input-wrap">
                <select data-bind="cooling.climateZone" data-action-change="climate">
                  ${Object.entries(CLIMATE_ZONES_VN).map(([k, z]) => `
                    <option value="${k}" ${c.climateZone === k ? 'selected' : ''}>${escapeHtml(z.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>
          </div>

          <div class="field-grid mt-12">
            <label class="field">
              <span class="field-label">Diện tích kính hướng nắng</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="cooling.glassArea" data-unit="area" value="${glassVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'ft²' : 'm²'}</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Hướng kính chính</span>
              <div class="input-wrap">
                <select data-bind="cooling.orientation">
                  ${Object.entries(ORIENTATION_SHGF).map(([k, o]) => `
                    <option value="${k}" ${c.orientation === k ? 'selected' : ''}>${escapeHtml(o.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Che nắng / Loại kính</span>
              <div class="input-wrap">
                <select data-bind="cooling.shading">
                  ${Object.entries(SHADING_FACTORS).map(([k, o]) => `
                    <option value="${k}" ${c.shading === k ? 'selected' : ''}>${escapeHtml(o.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Mái / Sàn trên</span>
              <div class="input-wrap">
                <select data-bind="cooling.roofType">
                  ${Object.entries(ROOF_TYPES).map(([k, o]) => `
                    <option value="${k}" ${c.roofType === k ? 'selected' : ''}>${escapeHtml(o.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>
          </div>

          <details class="adv-panel">
            <summary>Thông số nâng cao (Nhiệt độ, Chiếu sáng, Thiết bị, Dự phòng)</summary>
            <div class="adv-body field-grid">
              <label class="field">
                <span class="field-label">Nhiệt độ ngoài trời</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.5" data-bind="cooling.outdoorDB" data-unit="temp" value="${outT.value}" />
                  <span class="input-suffix">${outT.unit}</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Độ ẩm ngoài trời</span>
                <div class="input-wrap">
                  <input type="number" inputmode="numeric" step="1" min="20" max="100" data-bind="cooling.outdoorRH" value="${c.outdoorRH}" />
                  <span class="input-suffix">%RH</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Nhiệt độ trong phòng</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.5" data-bind="cooling.indoorDB" data-unit="temp" value="${inT.value}" />
                  <span class="input-suffix">${inT.unit}</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Độ ẩm trong phòng</span>
                <div class="input-wrap">
                  <input type="number" inputmode="numeric" step="1" min="30" max="80" data-bind="cooling.indoorRH" value="${c.indoorRH}" />
                  <span class="input-suffix">%RH</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Tường ngoài tiếp nắng</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="1" min="0" data-bind="cooling.exposedWallArea" data-unit="area" value="${wallVal}" />
                  <span class="input-suffix">${sys === 'IP' ? 'ft²' : 'm²'}</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Chiếu sáng</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="1" min="0" data-bind="cooling.lightingWm2" value="${c.lightingWm2}" />
                  <span class="input-suffix">W/m²</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Thiết bị điện</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="1" min="0" data-bind="cooling.equipmentWm2" value="${c.equipmentWm2}" />
                  <span class="input-suffix">W/m²</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Hệ số dự phòng <span class="hint" data-label="cooling.safetyFactorPct">${c.safetyFactorPct}%</span></span>
                <input class="slider" type="range" min="0" max="25" step="5" data-bind="cooling.safetyFactorPct" value="${c.safetyFactorPct}" />
              </label>
            </div>
          </details>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderCoolingResultsHtml(state)}
      </div>
    </div>
  `;
}
