import {
  VRV_DIFFUSER_TYPES,
  VRV_SERIES,
  calculateVrvSelection,
} from '../calc/daikinVrv.js';
import {
  FACTORS,
  fmt,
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

export function renderVrvResultsHtml(state) {
  const sys = state.unitSystem;
  const res = calculateVrvSelection(state.vrv);
  const u = res.unit;
  const isCassette = u.series === 'FXFQ';

  const flexDFmt = formatDimMm(res.flexDiaMm, sys);
  const vFmt = formatVelocity(res.flexVelMs, sys);
  const dpFmt = formatPressure(res.flexPressureDropPa, sys);
  const capDisp = sys === 'IP'
    ? { v: fmt(res.btuh, 0), u: 'BTU/h', alt: `${fmt(u.kw, 1)} kW · ${u.hp} HP` }
    : { v: fmt(u.kw, 1), u: 'kW', alt: `${fmt(res.btuh, 0)} BTU/h · ${u.hp} HP` };

  const flowMain = sys === 'IP'
    ? `${fmt(res.airflowM3h * FACTORS.M3H_TO_CFM, 0)} <small>CFM</small>`
    : `${fmt(res.airflowLs, 0)} <small>L/s</small>`;
  const flowSub = `${fmt(res.airflowM3h, 0)} m³/h · ${fmt(res.cmm, 1)} CMM`;

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Mã máy Daikin VRV đề xuất</div>
          <div class="result-primary">
            <span class="result-value" style="font-size:1.58rem">${escapeHtml(u.model)}</span>
          </div>
          <div class="result-alt">${capDisp.v} ${capDisp.u} (${capDisp.alt})</div>
        </div>
        <span class="status-chip ${res.velStatus}">${escapeHtml(res.velLabel)}</span>
      </div>

      <div class="kpi-strip cols-2">
        <div class="kpi-item">
          <div class="kpi-label">Lưu lượng gió máy</div>
          <div class="kpi-val">${flowMain}</div>
          <div class="kpi-label" style="margin-top:1px">${flowSub}</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Cột áp tĩnh (ESP)</div>
          <div class="kpi-val">${escapeHtml(u.espPa)}<small>${isCassette ? '' : 'Pa'}</small></div>
          <div class="kpi-label" style="margin-top:1px">Ống đồng: ${escapeHtml(u.pipe)}</div>
        </div>
      </div>

      ${!isCassette ? `
        <div class="callout">
          <div class="callout-title">Ống gió mềm &amp; Miệng gió tương ứng (${res.branchCount} nhánh)</div>
          <div class="callout-body">Ống mềm Ø${flexDFmt.value} ${flexDFmt.unit} · Cổ ${escapeHtml(res.diffuser.sizeText)}</div>
          <div class="callout-note">
            ${fmt(res.branchLs, 1)} L/s mỗi nhánh · v = ${vFmt.value} ${vFmt.unit} · Tổn thất ${dpFmt.value} ${dpFmt.unit} (${fmt(res.flexLenM, 1)} m/nhánh, tổng ${fmt(res.totalFlexM, 1)} m)
          </div>
        </div>

        <div class="kpi-strip">
          <div class="kpi-item">
            <div class="kpi-label">Cỡ ống gió mềm</div>
            <div class="kpi-val">Ø${flexDFmt.value}<small>${flexDFmt.unit}</small></div>
          </div>
          <div class="kpi-item">
            <div class="kpi-label">Vận tốc ống mềm</div>
            <div class="kpi-val">${vFmt.value}<small>${vFmt.unit}</small></div>
          </div>
          <div class="kpi-item">
            <div class="kpi-label">Miệng gió ngoài</div>
            <div class="kpi-val" style="font-size:0.78rem">${escapeHtml(res.diffuser.outerText)}</div>
          </div>
        </div>
      ` : `
        <div class="callout">
          <div class="callout-title">Lưu ý lắp đặt Cassette âm trần</div>
          <div class="callout-note">Model ${escapeHtml(u.model)} thổi trực tiếp 4 hướng qua mặt nạ BYCQ125 (kích thước thân máy ${escapeHtml(u.dim)} mm), không cần ống gió mềm cấp chính.</div>
        </div>
      `}
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">Bảng mã máy ${escapeHtml(u.series)} (chạm để chọn)</span>
        <span class="card-subtitle">Lưu lượng H (${sys === 'IP' ? 'CFM' : 'L/s'})</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Mã máy</th>
              <th>HP</th>
              <th>kW</th>
              <th>${sys === 'IP' ? 'CFM' : 'L/s'}</th>
              <th>Ống mềm</th>
            </tr>
          </thead>
          <tbody>
            ${res.seriesList.map((m) => {
              const isSel = m.id === u.id;
              const ls = (m.cmmHi * 1000) / 60;
              const flowCol = sys === 'IP' ? fmt(m.cmmHi * 60 * FACTORS.M3H_TO_CFM, 0) : fmt(ls, 0);
              const qBranch = ((m.cmmHi * 1000) / 60) / Math.max(1, m.flexBranches);
              const qDia = [100, 125, 150, 200, 250, 300, 350, 400].find((d) => (qBranch / 1000) / (Math.PI * (d / 1000) ** 2 / 4) <= 3.9) || 300;
              return `
                <tr class="clickable ${isSel ? 'selected-row' : ''}" data-pick-vrv-model="${m.id}">
                  <td class="mono"><strong>${escapeHtml(m.model)}</strong></td>
                  <td class="mono">${m.hp}</td>
                  <td class="mono">${fmt(m.kw, 1)}</td>
                  <td class="mono">${flowCol}</td>
                  <td class="mono">${m.series === 'FXFQ' ? '—' : `${m.flexBranches}×Ø${qDia}`}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary" style="flex:1" data-action="save-vrv">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu vào hồ sơ
      </button>
      ${!isCassette ? `
        <button type="button" class="btn btn-secondary" style="flex:1" data-action="vrv-to-duct">
          Tính ống chính ${icons.arrowRight.replace('<svg', '<svg width="16" height="16"')}
        </button>
      ` : ''}
    </div>
  `;
}

export function renderVrvView(state) {
  const v = state.vrv;
  const res = calculateVrvSelection(v);
  const seriesInfo = VRV_SERIES.find((s) => s.id === v.seriesId) || VRV_SERIES[0];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">FCU VRV Daikin</h1>
        <p class="page-desc">Chọn mã máy theo công suất, tra lưu lượng L/s &amp; cỡ ống gió mềm / miệng gió</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Dòng máy Daikin VRV</span>
          </div>
          <div class="chip-row" role="group" aria-label="Dòng máy Daikin VRV">
            ${VRV_SERIES.map((s) => `
              <button type="button" class="chip ${v.seriesId === s.id ? 'active' : ''}" data-set-vrv-series="${s.id}">
                ${escapeHtml(s.name)}
              </button>
            `).join('')}
          </div>
          <p class="card-subtitle mt-8">${escapeHtml(seriesInfo.desc)}</p>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên khu vực / Ký hiệu FCU</span>
              <div class="input-wrap">
                <input type="text" data-bind="vrv.tag" value="${escapeHtml(v.tag)}" placeholder="VD: FCU-3F-01 Phòng họp" />
              </div>
            </label>

            <label class="field span-2">
              <span class="field-label">
                Công suất lạnh yêu cầu (tự chọn mã)
                <span class="hint" data-label="vrv.targetKw">${fmt(v.targetKw, 1)} kW (${fmt(v.targetKw * 3412.14, 0)} BTU/h)</span>
              </span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="0.5" min="1" max="30" data-bind="vrv.targetKw" value="${v.targetKw}" />
                <span class="input-suffix">kW</span>
              </div>
              <input class="slider" type="range" min="2" max="28" step="0.5" data-bind="vrv.targetKw" value="${Math.min(28, v.targetKw)}" />
            </label>

            <label class="field">
              <span class="field-label">Cấp tốc độ quạt</span>
              <div class="input-wrap">
                <select data-bind="vrv.fanSpeed" data-action-change="rerender">
                  <option value="hi" ${v.fanSpeed === 'hi' ? 'selected' : ''}>High (Cao)</option>
                  <option value="med" ${v.fanSpeed === 'med' ? 'selected' : ''}>Medium (TB)</option>
                  <option value="lo" ${v.fanSpeed === 'lo' ? 'selected' : ''}>Low (Thấp)</option>
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Loại miệng gió</span>
              <div class="input-wrap">
                <select data-bind="vrv.diffuserType">
                  ${VRV_DIFFUSER_TYPES.map((d) => `
                    <option value="${d.id}" ${v.diffuserType === d.id ? 'selected' : ''}>${escapeHtml(d.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            ${v.seriesId !== 'FXFQ' ? `
              <label class="field">
                <span class="field-label">Số nhánh ống mềm</span>
                <div class="input-wrap">
                  <input type="number" inputmode="numeric" min="1" max="12" step="1" data-bind="vrv.branchCount" value="${v.branchCount}" />
                  <span class="input-suffix">nhánh</span>
                </div>
              </label>

              <label class="field">
                <span class="field-label">Dài ống mềm / nhánh</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" min="0.5" max="8" step="0.5" data-bind="vrv.flexLenM" value="${v.flexLenM}" />
                  <span class="input-suffix">m</span>
                </div>
              </label>
            ` : ''}
          </div>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderVrvResultsHtml(state)}
      </div>
    </div>

    <p class="hub-note" style="margin-top:14px">
      Dữ liệu tham khảo kỹ thuật theo catalog công bố; nhãn hiệu Daikin thuộc sở hữu của Daikin Industries, Ltd.
    </p>
  `;
}
