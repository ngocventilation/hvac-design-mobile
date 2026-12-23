import { PUMP_LOOP_PRESETS, calculatePumpSizing } from '../calc/chillerPump.js';
import { FACTORS, fmt } from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderPumpResultsHtml(state) {
  const sys = state.unitSystem;
  const res = calculatePumpSizing(state.pump);

  const headMain = sys === 'IP'
    ? { v: fmt(res.totalHeadFt, 1), u: 'ftH₂O' }
    : { v: fmt(res.totalHeadM, 1), u: 'mH₂O' };
  const flowMain = sys === 'IP'
    ? `${fmt(res.flowGpm, 1)}<small>GPM</small>`
    : `${fmt(res.flowLs, 2)}<small>L/s</small>`;

  const denom = Math.max(0.1, res.totalHeadM);
  const parts = [
    { label: 'Ống thẳng & phụ kiện', val: res.breakdown.pipeDropM, color: '#0d6e8a' },
    { label: 'Bình bay hơi / Ngưng tụ', val: res.breakdown.evapDropM, color: '#0284c7' },
    { label: 'Coil AHU / FCU bất lợi nhất', val: res.breakdown.coilDropM, color: '#0f766e' },
    { label: 'Van cân bằng / Điều khiển', val: res.breakdown.valveDropM, color: '#d97706' },
    { label: 'Y-strainer / Van khóa / Khớp mềm', val: res.breakdown.miscDropM, color: '#c2410c' },
    { label: 'Cột áp tĩnh (hệ hở)', val: res.breakdown.staticHeadM, color: '#475569' },
    { label: `Dự phòng (${state.pump.safetyPct}%)`, val: res.breakdown.safetyHeadM, color: '#94a3b8' },
  ].filter((p) => p.val > 0);

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Tổng cột áp bơm (TDH)</div>
          <div class="result-primary">
            <span class="result-value">${headMain.v}</span>
            <span class="result-unit">${headMain.u}</span>
          </div>
          <div class="result-alt">${fmt(res.totalHeadKpa, 1)} kPa · ${fmt(res.totalHeadBar, 2)} bar · ${fmt(res.totalHeadFt, 1)} ftH₂O</div>
        </div>
        <span class="status-chip ${res.npshStatus}">${res.systemType === 'open' ? `NPSHa ${fmt(res.npshAvailableM, 1)}m` : 'Hệ kín'}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Lưu lượng bơm</div>
          <div class="kpi-val">${flowMain}</div>
          <div class="kpi-label" style="margin-top:1px">${fmt(res.flowM3h, 1)} m³/h</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Công suất trục</div>
          <div class="kpi-val">${fmt(res.shaftKw, 2)}<small>kW</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Motor IEC gợi ý</div>
          <div class="kpi-val">${fmt(res.suggestedMotorKw, res.suggestedMotorKw < 10 ? 2 : 1)}<small>kW</small></div>
        </div>
      </div>

      <div class="stacked-bar" aria-label="Phân bổ cột áp bơm">
        ${parts.map((pt) => `<div class="bar-seg" style="width:${(pt.val / denom) * 100}%;background:${pt.color}"></div>`).join('')}
      </div>

      <div class="breakdown-list">
        ${parts.map((pt) => `
          <div class="breakdown-row">
            <span class="breakdown-name"><span class="dot" style="background:${pt.color}"></span>${escapeHtml(pt.label)}</span>
            <span class="breakdown-val">${sys === 'IP' ? `${fmt(pt.val * FACTORS.M_TO_FT, 1)} ft` : `${fmt(pt.val, 1)} m`}<span class="breakdown-pct">${fmt((pt.val / denom) * 100, 0)}%</span></span>
          </div>
        `).join('')}
      </div>

      <div class="callout ${res.npshStatus === 'ok' ? '' : 'warn'}">
        <div class="callout-title">Kiểm tra xâm thực (NPSHa)</div>
        <div class="callout-note">${escapeHtml(res.npshNote)}</div>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary" style="flex:1" data-action="save-pump">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu vào hồ sơ
      </button>
      <button type="button" class="btn btn-secondary" style="flex:1" data-action="pull-chiller-to-pump">
        Lấy từ tab Chiller
      </button>
    </div>
  `;
}

export function renderPumpView(state) {
  const p = state.pump;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tính bơm nước lạnh</h1>
        <p class="page-desc">Tổng cột áp TDH, lưu lượng, công suất motor IEC &amp; kiểm tra NPSHa</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Cấu hình vòng tuần hoàn</span>
          </div>
          <div class="chip-row" role="group" aria-label="Loại vòng bơm">
            ${PUMP_LOOP_PRESETS.map((pr) => `
              <button type="button" class="chip" data-preset-pump="${pr.id}">
                ${escapeHtml(pr.label)}
              </button>
            `).join('')}
          </div>

          <div class="seg-control mt-12" role="tablist">
            <button type="button" class="seg-btn ${p.mode === 'flow' ? 'active' : ''}" data-set-pump-mode="flow">Nhập L/s</button>
            <button type="button" class="seg-btn ${p.mode === 'kw' ? 'active' : ''}" data-set-pump-mode="kw">Từ kW lạnh</button>
          </div>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên bơm / Ký hiệu</span>
              <div class="input-wrap">
                <input type="text" data-bind="pump.name" value="${escapeHtml(p.name)}" />
              </div>
            </label>

            ${p.mode === 'flow' ? `
              <label class="field">
                <span class="field-label">Lưu lượng bơm</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.5" min="0.1" data-bind="pump.flowLs" value="${p.flowLs}" />
                  <span class="input-suffix">L/s</span>
                </div>
              </label>
            ` : `
              <label class="field">
                <span class="field-label">Công suất lạnh</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="10" min="1" data-bind="pump.coolingKw" value="${p.coolingKw}" />
                  <span class="input-suffix">kW</span>
                </div>
              </label>
            `}

            <label class="field">
              <span class="field-label">Kiểu hệ thống</span>
              <div class="input-wrap">
                <select data-bind="pump.systemType" data-action-change="rerender">
                  <option value="closed" ${p.systemType === 'closed' ? 'selected' : ''}>Hệ kín (Chiller)</option>
                  <option value="open" ${p.systemType === 'open' ? 'selected' : ''}>Hệ hở (Tháp giải nhiệt)</option>
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Tổn thất ống &amp; co tê</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="pump.pipeDropM" value="${p.pipeDropM}" />
                <span class="input-suffix">m</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Bình bay hơi / Ngưng</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="pump.evapDropM" value="${p.evapDropM}" />
                <span class="input-suffix">m</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Coil AHU / FCU</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="pump.coilDropM" value="${p.coilDropM}" />
                <span class="input-suffix">m</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Van cân bằng / ĐK</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="pump.valveDropM" value="${p.valveDropM}" />
                <span class="input-suffix">m</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Lọc Y / Khớp mềm</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="pump.miscDropM" value="${p.miscDropM}" />
                <span class="input-suffix">m</span>
              </div>
            </label>

            ${p.systemType === 'open' ? `
              <label class="field">
                <span class="field-label">Chênh cao tĩnh (tháp)</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.5" min="0" data-bind="pump.staticHeadM" value="${p.staticHeadM}" />
                  <span class="input-suffix">m</span>
                </div>
              </label>
            ` : ''}
          </div>

          <details class="adv-panel">
            <summary>Hiệu suất bơm, dự phòng &amp; ΔT nước</summary>
            <div class="adv-body field-grid">
              <label class="field">
                <span class="field-label">Hiệu suất bơm η <span class="hint" data-label="pump.pumpEff">${fmt(p.pumpEff * 100, 0)}%</span></span>
                <input class="slider" type="range" min="0.45" max="0.86" step="0.01" data-bind="pump.pumpEff" value="${p.pumpEff}" />
              </label>
              <label class="field">
                <span class="field-label">Hệ số dự phòng <span class="hint" data-label="pump.safetyPct">${p.safetyPct}%</span></span>
                <input class="slider" type="range" min="0" max="25" step="5" data-bind="pump.safetyPct" value="${p.safetyPct}" />
              </label>
            </div>
          </details>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderPumpResultsHtml(state)}
      </div>
    </div>
  `;
}
