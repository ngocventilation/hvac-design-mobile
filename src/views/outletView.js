import { OUTLET_TYPES, ROOM_NC_LIMITS, calculateAirOutlet } from '../calc/airOutlet.js';
import { FACTORS, fmt } from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderOutletResultsHtml(state) {
  const sys = state.unitSystem;
  const res = calculateAirOutlet(state.outlet);

  const flowEach = sys === 'IP'
    ? `${fmt(res.flowCfm, 0)}<small>CFM</small>`
    : `${fmt(res.flowLs, 1)}<small>L/s</small>`;
  const velDisp = sys === 'IP'
    ? `${fmt(res.actualNeckVelMs * FACTORS.MS_TO_FPM, 0)}<small>FPM</small>`
    : `${fmt(res.actualNeckVelMs, 2)}<small>m/s</small>`;
  const dpDisp = sys === 'IP'
    ? `${fmt(res.pressureDropPa * FACTORS.PA_TO_INWG, 3)}<small>inWG</small>`
    : `${fmt(res.pressureDropPa, 1)}<small>Pa</small>`;
  const throwDisp = res.throwM > 0
    ? (sys === 'IP' ? `${fmt(res.throwM * FACTORS.M_TO_FT, 1)}<small>ft</small>` : `${fmt(res.throwM, 1)}<small>m</small>`)
    : '—';

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Kích thước cổ tiêu chuẩn (${res.qty} cái)</div>
          <div class="result-primary">
            <span class="result-value" style="font-size:1.72rem">${escapeHtml(res.sizeText)}</span>
          </div>
          <div class="result-alt">${escapeHtml(res.faceText)} · ${escapeHtml(res.outlet.label)}</div>
        </div>
        <span class="status-chip ${res.status.level}">${escapeHtml(res.status.label)}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Lưu lượng / 1 cái</div>
          <div class="kpi-val">${flowEach}</div>
          <div class="kpi-label" style="margin-top:1px">${fmt(res.flowM3h, 0)} m³/h</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Vận tốc cổ</div>
          <div class="kpi-val">${velDisp}</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Độ ồn ước tính</div>
          <div class="kpi-val">NC ${res.ncEstimate}<small>/ ${res.room.maxNc}</small></div>
        </div>
      </div>

      <div class="kpi-strip cols-2">
        <div class="kpi-item">
          <div class="kpi-label">Tổn thất áp suất (ΔP)</div>
          <div class="kpi-val">${dpDisp}</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Tầm ném (Throw T₀.₂₅)</div>
          <div class="kpi-val">${throwDisp}</div>
        </div>
      </div>

      <div class="callout ${res.status.level === 'ok' ? '' : res.status.level === 'warn' ? 'warn' : 'err'}">
        <div class="callout-title">Đánh giá khí động &amp; độ ồn (${escapeHtml(res.room.label)})</div>
        <div class="callout-note">${escapeHtml(res.status.note)}</div>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary btn-block" data-action="save-outlet">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu miệng gió vào hồ sơ
      </button>
    </div>
  `;
}

export function renderOutletView(state) {
  const o = state.outlet;
  const activeType = OUTLET_TYPES.find((t) => t.id === o.typeId) || OUTLET_TYPES[0];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Chọn miệng gió chuyên sâu</h1>
        <p class="page-desc">Tính cỡ cổ/mặt, tầm ném (Throw), tổn thất áp (Pa) &amp; kiểm tra độ ồn NC</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="field-grid">
            <label class="field span-2">
              <span class="field-label">Ký hiệu / Khu vực lắp</span>
              <div class="input-wrap">
                <input type="text" data-bind="outlet.name" value="${escapeHtml(o.name)}" />
              </div>
            </label>

            <label class="field span-2">
              <span class="field-label">Loại miệng gió</span>
              <div class="input-wrap">
                <select data-bind="outlet.typeId" data-action-change="outletType">
                  ${OUTLET_TYPES.map((t) => `
                    <option value="${t.id}" ${o.typeId === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Tổng lưu lượng gió</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="10" min="10" data-bind="outlet.totalFlowLs" value="${o.totalFlowLs}" />
                <span class="input-suffix">L/s</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Số lượng miệng gió</span>
              <div class="input-wrap">
                <input type="number" inputmode="numeric" step="1" min="1" max="100" data-bind="outlet.qty" value="${o.qty}" />
                <span class="input-suffix">cái</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Loại phòng (chuẩn NC)</span>
              <div class="input-wrap">
                <select data-bind="outlet.roomId">
                  ${ROOM_NC_LIMITS.map((r) => `
                    <option value="${r.id}" ${o.roomId === r.id ? 'selected' : ''}>${escapeHtml(r.label)} (≤ NC ${r.maxNc})</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Vận tốc mục tiêu</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.2" min="1.2" max="9" data-bind="outlet.targetVelMs" value="${o.targetVelMs}" />
                <span class="input-suffix">m/s</span>
              </div>
            </label>

            ${activeType.kind === 'slot' ? `
              <label class="field span-2">
                <span class="field-label">Số khe (Linear Slot)</span>
                <div class="input-wrap">
                  <select data-bind="outlet.slotCount">
                    <option value="0" ${Number(o.slotCount) === 0 ? 'selected' : ''}>Tự động chọn số khe tối ưu</option>
                    <option value="1" ${Number(o.slotCount) === 1 ? 'selected' : ''}>1 khe (25 mm)</option>
                    <option value="2" ${Number(o.slotCount) === 2 ? 'selected' : ''}>2 khe (50 mm)</option>
                    <option value="3" ${Number(o.slotCount) === 3 ? 'selected' : ''}>3 khe (75 mm)</option>
                    <option value="4" ${Number(o.slotCount) === 4 ? 'selected' : ''}>4 khe (100 mm)</option>
                  </select>
                </div>
              </label>
            ` : ''}
          </div>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderOutletResultsHtml(state)}
      </div>
    </div>
  `;
}
