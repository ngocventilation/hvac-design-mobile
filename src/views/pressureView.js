import { FITTING_LIBRARY, calculatePressureDrop } from '../calc/pressureDrop.js';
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

export function renderPressureResultsHtml(state) {
  const sys = state.unitSystem;
  const res = calculatePressureDrop(state.pressure);
  const totalP = formatPressure(res.designTotalPa, sys);
  const strP = formatPressure(res.straightPa, sys);
  const fitP = formatPressure(res.fittingPa, sys);
  const cmpP = formatPressure(res.componentPa, sys);
  const safP = formatPressure(res.safetyPa, sys);
  const vel = formatVelocity(res.duct.velocityMs, sys);

  const denom = Math.max(1, res.designTotalPa);
  const parts = [
    { label: 'Ống thẳng', val: res.straightPa, fmt: strP, color: '#0d6e8a' },
    { label: 'Phụ kiện (co, tê, van)', val: res.fittingPa, fmt: fitP, color: '#d97706' },
    { label: 'Thiết bị (lọc, coil, miệng)', val: res.componentPa, fmt: cmpP, color: '#0f766e' },
    { label: `Dự phòng (${state.pressure.safetyPct}%)`, val: res.safetyPa, fmt: safP, color: '#64748b' },
  ];

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Cột áp tĩnh yêu cầu (ESP)</div>
          <div class="result-primary">
            <span class="result-value">${totalP.value}</span>
            <span class="result-unit">${totalP.unit}</span>
          </div>
          <div class="result-alt">${totalP.alt} · Trước dự phòng: ${formatPressure(res.rawTotalPa, sys).value} ${totalP.unit}</div>
        </div>
        <span class="status-chip ${res.duct.velocityMs > 10 ? 'warn' : 'ok'}">${vel.value} ${vel.unit}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Áp suất động Pv</div>
          <div class="kpi-val">${formatPressure(res.duct.dynamicPressurePa, sys).value}<small>${totalP.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Công suất trục quạt</div>
          <div class="kpi-val">${fmt(res.shaftPowerKw, 2)}<small>kW</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Công suất motor gợi ý</div>
          <div class="kpi-val">${fmt(res.motorInputKw, 2)}<small>kW</small></div>
        </div>
      </div>

      <div class="stacked-bar" aria-label="Phân bổ tổn thất áp suất">
        ${parts.map((pt) => `<div class="bar-seg" style="width:${(pt.val / denom) * 100}%;background:${pt.color}"></div>`).join('')}
      </div>

      <div class="breakdown-list">
        ${parts.map((pt) => `
          <div class="breakdown-row">
            <span class="breakdown-name"><span class="dot" style="background:${pt.color}"></span>${pt.label}</span>
            <span class="breakdown-val">${pt.fmt.value} ${pt.fmt.unit}<span class="breakdown-pct">${fmt((pt.val / denom) * 100, 0)}%</span></span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">Chi tiết tổn thất theo phụ kiện</span>
        <span class="card-subtitle mono">${res.itemResults.length} mục</span>
      </div>
      ${res.itemResults.length ? `
        <div class="breakdown-list">
          ${res.itemResults.map((it) => {
            const p = formatPressure(it.totalPa, sys);
            return `
              <div class="breakdown-row">
                <span class="breakdown-name">${escapeHtml(it.name)} ×${it.qty}</span>
                <span class="breakdown-val">${p.value} ${p.unit}</span>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<div class="empty-state" style="padding:14px">Chưa có phụ kiện nào trong tuyến ống.</div>'}
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary btn-block" data-action="save-pressure">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu kết quả cột áp vào hồ sơ
      </button>
    </div>
  `;
}

export function renderPressureView(state) {
  const p = state.pressure;
  const sys = state.unitSystem;
  const flowVal = sys === 'IP' ? Math.round(p.airflowM3h * FACTORS.M3H_TO_CFM) : Math.round(p.airflowM3h);
  const lenVal = sys === 'IP' ? +(p.lengthM * FACTORS.M_TO_FT).toFixed(1) : p.lengthM;
  const wVal = formatDimMm(p.widthMm, sys).value;
  const hVal = formatDimMm(p.heightMm, sys).value;
  const dVal = formatDimMm(p.diameterMm, sys).value;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tổn thất áp suất tĩnh</h1>
        <p class="page-desc">Tính cột áp quạt (ESP) nhánh bất lợi nhất &amp; ước tính công suất motor</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Thông số tuyến ống chính</span>
          </div>

          <div class="seg-control" role="tablist">
            <button type="button" class="seg-btn ${p.shape === 'rect' ? 'active' : ''}" data-set-p-shape="rect">Ống chữ nhật</button>
            <button type="button" class="seg-btn ${p.shape === 'round' ? 'active' : ''}" data-set-p-shape="round">Ống tròn</button>
          </div>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên nhánh tính toán</span>
              <div class="input-wrap">
                <input type="text" data-bind="pressure.runName" value="${escapeHtml(p.runName)}" />
              </div>
            </label>

            <label class="field">
              <span class="field-label">Lưu lượng gió <span class="hint" data-label="pressure.airflowM3h">${formatAirflow(p.airflowM3h, sys).alt}</span></span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="50" min="10" data-bind="pressure.airflowM3h" data-unit="airflow" value="${flowVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'CFM' : 'm³/h'}</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Chiều dài ống thẳng</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="1" min="0" data-bind="pressure.lengthM" data-unit="length" value="${lenVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'ft' : 'm'}</span>
              </div>
            </label>

            ${p.shape === 'rect' ? `
              <label class="field">
                <span class="field-label">Rộng W</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="${sys === 'IP' ? 1 : 50}" min="100" data-bind="pressure.widthMm" data-unit="mm" value="${wVal}" />
                  <span class="input-suffix">${sys === 'IP' ? 'in' : 'mm'}</span>
                </div>
              </label>
              <label class="field">
                <span class="field-label">Cao H</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="${sys === 'IP' ? 1 : 50}" min="100" data-bind="pressure.heightMm" data-unit="mm" value="${hVal}" />
                  <span class="input-suffix">${sys === 'IP' ? 'in' : 'mm'}</span>
                </div>
              </label>
            ` : `
              <label class="field span-2">
                <span class="field-label">Đường kính D</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="${sys === 'IP' ? 1 : 25}" min="80" data-bind="pressure.diameterMm" data-unit="mm" value="${dVal}" />
                  <span class="input-suffix">${sys === 'IP' ? 'in' : 'mm'}</span>
                </div>
              </label>
            `}
          </div>

          <details class="adv-panel">
            <summary>Hiệu suất quạt &amp; hệ số dự phòng</summary>
            <div class="adv-body field-grid">
              <label class="field">
                <span class="field-label">Hiệu suất quạt (η) <span class="hint" data-label="pressure.fanEfficiency">${fmt(p.fanEfficiency * 100, 0)}%</span></span>
                <input class="slider" type="range" min="0.4" max="0.85" step="0.01" data-bind="pressure.fanEfficiency" value="${p.fanEfficiency}" />
              </label>
              <label class="field">
                <span class="field-label">Hệ số dự phòng <span class="hint" data-label="pressure.safetyPct">${p.safetyPct}%</span></span>
                <input class="slider" type="range" min="0" max="30" step="5" data-bind="pressure.safetyPct" value="${p.safetyPct}" />
              </label>
            </div>
          </details>
        </div>

        <div class="card mt-12">
          <div class="card-header">
            <span class="card-title">Phụ kiện &amp; thiết bị trên tuyến</span>
          </div>

          <div class="fitting-list">
            ${p.items.map((row) => {
              const def = FITTING_LIBRARY.find((f) => f.id === row.fittingId);
              if (!def) return '';
              const meta = def.type === 'zeta' ? `ζ = ${def.zeta}` : `ΔP cố định = ${def.fixedPa} Pa`;
              return `
                <div class="fitting-row">
                  <div class="fitting-info">
                    <div class="fitting-name">${escapeHtml(def.name)}</div>
                    <div class="fitting-meta">${meta}</div>
                  </div>
                  <div class="stepper">
                    <button type="button" data-fit-dec="${row.id}" aria-label="Giảm số lượng">−</button>
                    <span>${row.qty}</span>
                    <button type="button" data-fit-inc="${row.id}" aria-label="Tăng số lượng">+</button>
                  </div>
                  <button type="button" class="row-del-btn" data-fit-del="${row.id}" aria-label="Xóa phụ kiện">
                    ${icons.trash.replace('<svg', '<svg width="16" height="16"')}
                  </button>
                </div>
              `;
            }).join('')}
          </div>

          <div class="btn-row mt-12">
            <div class="input-wrap" style="flex:1;min-width:180px">
              <select data-bind="pressure.addFittingId">
                ${FITTING_LIBRARY.map((f) => `
                  <option value="${f.id}" ${p.addFittingId === f.id ? 'selected' : ''}>
                    ${escapeHtml(f.name)} (${f.type === 'zeta' ? `ζ=${f.zeta}` : `${f.fixedPa}Pa`})
                  </option>
                `).join('')}
              </select>
            </div>
            <button type="button" class="btn btn-secondary" data-action="add-fitting">
              ${icons.plus.replace('<svg', '<svg width="15" height="15"')} Thêm
            </button>
          </div>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderPressureResultsHtml(state)}
      </div>
    </div>
  `;
}
