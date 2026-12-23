import {
  DIFFUSER_PRESETS,
  VENTILATION_SPACES,
  calculateAffinityLaws,
  calculateVentilation,
} from '../calc/ventilation.js';
import {
  FACTORS,
  fmt,
  formatAirflow,
  formatDimMm,
  formatPressure,
  formatVelocity,
} from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderVentResultsHtml(state) {
  const sys = state.unitSystem;
  const v = state.vent;
  const res = calculateVentilation(v);
  const flow = formatAirflow(res.designFlowM3h, sys);
  const byAch = formatAirflow(res.flowByAchM3h, sys);
  const byOcc = formatAirflow(res.flowByOccupancyM3h, sys);
  const perDiff = formatAirflow(res.diffuser.flowPerDiffuserM3h, sys);
  const neckF = formatDimMm(res.diffuser.neckSideMm, sys);
  const faceF = formatDimMm(res.diffuser.faceSideMm, sys);
  const fVel = formatVelocity(res.diffuser.actualFaceVelMs, sys);

  const fan = calculateAffinityLaws({
    q1: v.fanQ1,
    p1: v.fanP1,
    kw1: v.fanKw1,
    n1: v.fanN1,
    n2: v.fanN2,
  });
  const fanQ2 = formatAirflow(fan.q2, sys);
  const fanP2 = formatPressure(fan.p2, sys);

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Lưu lượng thông gió thiết kế</div>
          <div class="result-primary">
            <span class="result-value">${flow.value}</span>
            <span class="result-unit">${flow.unit}</span>
          </div>
          <div class="result-alt">${flow.alt} · ACH thực tế: ${fmt(res.effectiveAch, 1)} lần/h</div>
        </div>
        <span class="status-chip ok">TCVN 5687</span>
      </div>

      <div class="kpi-strip cols-2">
        <div class="kpi-item">
          <div class="kpi-label">Theo bội số ACH (${fmt(res.achSelected, 0)})</div>
          <div class="kpi-val">${byAch.value}<small>${byAch.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Theo người &amp; diện tích</div>
          <div class="kpi-val">${byOcc.value}<small>${byOcc.unit}</small></div>
        </div>
      </div>

      <div class="callout">
        <div class="callout-title">Giá trị chi phối</div>
        <div class="callout-note">${escapeHtml(res.governingMethod)}</div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Cổ miệng gió (${res.diffuser.qty} cái)</div>
          <div class="kpi-val">${neckF.value}×${neckF.value}<small>${neckF.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Mặt ngoài gợi ý</div>
          <div class="kpi-val">${faceF.value}×${faceF.value}<small>${faceF.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Lưu lượng / 1 miệng</div>
          <div class="kpi-val">${perDiff.value}<small>${perDiff.unit}</small></div>
          <div class="kpi-label" style="margin-top:1px">${fVel.value} ${fVel.unit}</div>
        </div>
      </div>
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">Định luật đồng dạng quạt (Affinity Laws)</span>
        <span class="card-subtitle mono">N₂/N₁ = ${fmt(fan.ratio * 100, 0)}%</span>
      </div>
      <div class="kpi-strip" style="margin-top:0;padding-top:0;border-top:none">
        <div class="kpi-item">
          <div class="kpi-label">Lưu lượng Q₂ (∝ N)</div>
          <div class="kpi-val">${fanQ2.value}<small>${fanQ2.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Cột áp P₂ (∝ N²)</div>
          <div class="kpi-val">${fanP2.value}<small>${fanP2.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Điện năng W₂ (∝ N³)</div>
          <div class="kpi-val">${fmt(fan.kw2, 2)}<small>kW</small></div>
        </div>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary" style="flex:1" data-action="save-vent">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu vào hồ sơ
      </button>
      <button type="button" class="btn btn-secondary" style="flex:1" data-action="vent-to-duct">
        Tính ống gió ${icons.arrowRight.replace('<svg', '<svg width="16" height="16"')}
      </button>
    </div>
  `;
}

export function renderVentView(state) {
  const v = state.vent;
  const sys = state.unitSystem;
  const space = VENTILATION_SPACES.find((s) => s.id === v.spaceId) || VENTILATION_SPACES[0];
  const areaVal = sys === 'IP' ? +(v.area * FACTORS.M2_TO_FT2).toFixed(1) : v.area;
  const heightVal = sys === 'IP' ? +(v.height * FACTORS.M_TO_FT).toFixed(1) : v.height;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Gió tươi &amp; Thông gió</h1>
        <p class="page-desc">Tính lưu lượng ACH, chọn miệng gió &amp; biến tần quạt (Affinity Laws)</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="field-grid">
            <label class="field span-2">
              <span class="field-label">Tên phòng / Khu vực</span>
              <div class="input-wrap">
                <input type="text" data-bind="vent.roomName" value="${escapeHtml(v.roomName)}" />
              </div>
            </label>

            <label class="field span-2">
              <span class="field-label">Loại không gian (TCVN 5687 / ASHRAE 62.1)</span>
              <div class="input-wrap">
                <select data-bind="vent.spaceId" data-action-change="ventSpace">
                  ${VENTILATION_SPACES.map((s) => `
                    <option value="${s.id}" ${v.spaceId === s.id ? 'selected' : ''}>${escapeHtml(s.label)} (${s.achMin}–${s.achMax} ACH)</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Diện tích sàn</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="1" min="1" data-bind="vent.area" data-unit="area" value="${areaVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'ft²' : 'm²'}</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Chiều cao trần</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.1" min="2" data-bind="vent.height" data-unit="length" value="${heightVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'ft' : 'm'}</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Số người</span>
              <div class="input-wrap">
                <input type="number" inputmode="numeric" step="1" min="0" data-bind="vent.people" value="${v.people}" />
                <span class="input-suffix">người</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Bội số ACH <span class="hint" data-label="vent.ach">${v.ach} /h</span></span>
              <input class="slider" type="range" min="${Math.max(2, space.achMin - 2)}" max="${Math.max(15, space.achMax + 5)}" step="1" data-bind="vent.ach" value="${v.ach}" />
            </label>
          </div>
        </div>

        <div class="card mt-12">
          <div class="card-header">
            <span class="card-title">Chọn nhanh kích thước miệng gió</span>
          </div>
          <div class="field-grid">
            <label class="field">
              <span class="field-label">Loại miệng gió</span>
              <div class="input-wrap">
                <select data-bind="vent.diffuserId">
                  ${DIFFUSER_PRESETS.map((d) => `
                    <option value="${d.id}" ${v.diffuserId === d.id ? 'selected' : ''}>${escapeHtml(d.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Số lượng miệng gió</span>
              <div class="input-wrap">
                <input type="number" inputmode="numeric" min="1" max="100" step="1" data-bind="vent.diffuserQty" value="${v.diffuserQty}" />
                <span class="input-suffix">cái</span>
              </div>
            </label>
          </div>

          <details class="adv-panel">
            <summary>Máy tính điều tốc quạt / Biến tần (VFD)</summary>
            <div class="adv-body field-grid">
              <label class="field">
                <span class="field-label">Lưu lượng gốc Q₁</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" data-bind="vent.fanQ1" value="${v.fanQ1}" />
                  <span class="input-suffix">m³/h</span>
                </div>
              </label>
              <label class="field">
                <span class="field-label">Cột áp gốc P₁</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" data-bind="vent.fanP1" value="${v.fanP1}" />
                  <span class="input-suffix">Pa</span>
                </div>
              </label>
              <label class="field">
                <span class="field-label">Công suất gốc W₁</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.05" data-bind="vent.fanKw1" value="${v.fanKw1}" />
                  <span class="input-suffix">kW</span>
                </div>
              </label>
              <label class="field">
                <span class="field-label">Tốc độ gốc N₁</span>
                <div class="input-wrap">
                  <input type="number" inputmode="numeric" data-bind="vent.fanN1" value="${v.fanN1}" />
                  <span class="input-suffix">RPM</span>
                </div>
              </label>
              <label class="field span-2">
                <span class="field-label">Tốc độ mới N₂ <span class="hint" data-label="vent.fanN2">${v.fanN2} RPM</span></span>
                <input class="slider" type="range" min="400" max="2900" step="10" data-bind="vent.fanN2" value="${v.fanN2}" />
              </label>
            </div>
          </details>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderVentResultsHtml(state)}
      </div>
    </div>
  `;
}
