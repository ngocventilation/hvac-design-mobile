import {
  CHILLER_MATERIALS,
  CHILLER_PRESETS,
  sizeChillerPipe,
} from '../calc/chillerPipe.js';
import { FACTORS, fmt } from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderChillerResultsHtml(state) {
  const sys = state.unitSystem;
  const res = sizeChillerPipe(state.chiller);
  const a = res.active;

  const velDisp = sys === 'IP'
    ? { v: fmt(a.velocityMs * FACTORS.M_TO_FT, 2), u: 'ft/s' }
    : { v: fmt(a.velocityMs, 2), u: 'm/s' };
  const fricDisp = sys === 'IP'
    ? { v: fmt(a.ftPer100ft, 2), u: 'ft/100ft' }
    : { v: fmt(a.frictionPaPerM, 0), u: 'Pa/m' };
  const flowPrimary = sys === 'IP'
    ? `${fmt(res.flowGpm, 1)}<small>GPM</small>`
    : `${fmt(res.flowLs, 2)}<small>L/s</small>`;
  const headDisp = sys === 'IP'
    ? `${fmt(res.totalHeadM * FACTORS.M_TO_FT, 2)}<small>ftH₂O</small>`
    : `${fmt(res.totalHeadM, 2)}<small>mH₂O</small>`;

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Cỡ ống nước lạnh đề xuất (${escapeHtml(res.material.label)})</div>
          <div class="result-primary">
            <span class="result-value">${escapeHtml(a.dn)}</span>
            <span class="result-unit">OD ${a.odMm} mm</span>
          </div>
          <div class="result-alt">Trong ID ${a.idMm} mm · Cách nhiệt gợi ý: dày ${a.insulMm} mm</div>
        </div>
        <span class="status-chip ${res.status.level}">${escapeHtml(res.status.label)}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Lưu lượng nước</div>
          <div class="kpi-val">${flowPrimary}</div>
          <div class="kpi-label" style="margin-top:1px">${fmt(res.flowM3h, 1)} m³/h · ${fmt(res.flowGpm, 1)} GPM</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Vận tốc nước</div>
          <div class="kpi-val">${velDisp.v}<small>${velDisp.u}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Tổn thất ma sát</div>
          <div class="kpi-val">${fricDisp.v}<small>${fricDisp.u}</small></div>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Công suất lạnh</div>
          <div class="kpi-val">${fmt(res.coolingKw, 1)}<small>kW</small></div>
          <div class="kpi-label" style="margin-top:1px">${fmt(res.coolingRt, 1)} RT · ΔT ${res.deltaTC}°C</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Tổn thất tuyến (${fmt(res.effectiveLengthM, 0)}m eq)</div>
          <div class="kpi-val">${headDisp}</div>
          <div class="kpi-label" style="margin-top:1px">${fmt(res.totalDropKpa, 1)} kPa</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Công suất bơm sơ bộ</div>
          <div class="kpi-val">${fmt(res.pumpPowerKw, 2)}<small>kW</small></div>
        </div>
      </div>

      <div class="callout ${res.status.level === 'ok' ? '' : res.status.level === 'warn' ? 'warn' : 'err'}">
        <div class="callout-title">Đánh giá thủy lực (${escapeHtml(a.label)})</div>
        <div class="callout-note">${escapeHtml(res.status.note)}</div>
      </div>
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">So sánh các cỡ ống lân cận (chạm để chọn)</span>
        <span class="card-subtitle">● = đề xuất</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cỡ ống</th>
              <th>ID (mm)</th>
              <th>v (${sys === 'IP' ? 'ft/s' : 'm/s'})</th>
              <th>ΔP/L (${sys === 'IP' ? 'ft/100ft' : 'Pa/m'})</th>
            </tr>
          </thead>
          <tbody>
            ${res.options.map((opt) => {
              const isSel = opt.dn === a.dn;
              const isRec = opt.dn === res.recommendedDn;
              const vStr = sys === 'IP' ? fmt(opt.velocityMs * FACTORS.M_TO_FT, 2) : fmt(opt.velocityMs, 2);
              const fStr = sys === 'IP' ? fmt(opt.ftPer100ft, 2) : fmt(opt.frictionPaPerM, 0);
              return `
                <tr class="clickable ${isSel ? 'selected-row' : ''}" data-pick-chiller-dn="${escapeHtml(opt.dn)}">
                  <td class="mono"><strong>${escapeHtml(opt.dn)}</strong>${isRec ? ' <span class="text-ok" style="font-size:0.65rem">●</span>' : ''}</td>
                  <td class="mono">${opt.idMm}</td>
                  <td class="mono">${vStr}</td>
                  <td class="mono">${fStr}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary btn-block" data-action="save-chiller">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu tuyến ống Chiller vào hồ sơ
      </button>
    </div>
  `;
}

export function renderChillerView(state) {
  const c = state.chiller;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Ống nước Chiller</h1>
        <p class="page-desc">Tính lưu lượng nước lạnh, cỡ ống thép/PPR/đồng &amp; tổn thất ma sát (ASHRAE Ch. 22)</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Nhánh mẫu nhanh</span>
          </div>
          <div class="chip-row" role="group" aria-label="Nhánh mẫu Chiller">
            ${CHILLER_PRESETS.map((p) => `
              <button type="button" class="chip" data-preset-chiller="${p.id}">
                ${escapeHtml(p.label)}
              </button>
            `).join('')}
          </div>

          <div class="seg-control mt-12" role="tablist" aria-label="Cách nhập lưu lượng">
            <button type="button" class="seg-btn ${c.mode === 'kw' ? 'active' : ''}" data-set-ch-mode="kw">Từ công suất (kW)</button>
            <button type="button" class="seg-btn ${c.mode === 'flow' ? 'active' : ''}" data-set-ch-mode="flow">Nhập lưu lượng (L/s)</button>
          </div>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên tuyến ống</span>
              <div class="input-wrap">
                <input type="text" data-bind="chiller.name" value="${escapeHtml(c.name)}" placeholder="VD: Ống cấp CHWS Trục Riser 1" />
              </div>
            </label>

            ${c.mode === 'kw' ? `
              <label class="field">
                <span class="field-label">Công suất lạnh</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="1" min="0.5" data-bind="chiller.coolingKw" value="${c.coolingKw}" />
                  <span class="input-suffix">kW</span>
                </div>
              </label>
              <label class="field">
                <span class="field-label">Chênh lệch ΔT nước</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.5" min="2" max="12" data-bind="chiller.deltaTC" value="${c.deltaTC}" />
                  <span class="input-suffix">°C</span>
                </div>
              </label>
            ` : `
              <label class="field span-2">
                <span class="field-label">Lưu lượng nước lạnh</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.1" min="0.05" data-bind="chiller.flowLs" value="${c.flowLs}" />
                  <span class="input-suffix">L/s</span>
                </div>
              </label>
            `}

            <label class="field">
              <span class="field-label">Vật liệu ống</span>
              <div class="input-wrap">
                <select data-bind="chiller.materialId" data-action-change="chMaterial">
                  ${CHILLER_MATERIALS.map((m) => `
                    <option value="${m.id}" ${c.materialId === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Tiêu chí chọn cỡ</span>
              <div class="input-wrap">
                <select data-bind="chiller.method" data-action-change="rerender">
                  <option value="friction" ${c.method === 'friction' ? 'selected' : ''}>Ma sát tối đa (Pa/m)</option>
                  <option value="velocity" ${c.method === 'velocity' ? 'selected' : ''}>Vận tốc tối đa (m/s)</option>
                </select>
              </div>
            </label>

            ${c.method === 'friction' ? `
              <label class="field">
                <span class="field-label">Ma sát giới hạn</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="25" min="50" max="500" data-bind="chiller.maxFrictionPaM" value="${c.maxFrictionPaM}" />
                  <span class="input-suffix">Pa/m</span>
                </div>
              </label>
            ` : `
              <label class="field">
                <span class="field-label">Vận tốc giới hạn</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.1" min="0.5" max="3.0" data-bind="chiller.maxVelocityMs" value="${c.maxVelocityMs}" />
                  <span class="input-suffix">m/s</span>
                </div>
              </label>
            `}

            <label class="field">
              <span class="field-label">Chiều dài 1 chiều</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="5" min="1" data-bind="chiller.lengthM" value="${c.lengthM}" />
                <span class="input-suffix">m</span>
              </div>
            </label>
          </div>

          <details class="adv-panel">
            <summary>Hệ số phụ kiện &amp; hiệu suất bơm</summary>
            <div class="adv-body field-grid">
              <label class="field">
                <span class="field-label">Phụ kiện tương đương <span class="hint" data-label="chiller.fittingAllowancePct">+${c.fittingAllowancePct}%</span></span>
                <input class="slider" type="range" min="0" max="80" step="5" data-bind="chiller.fittingAllowancePct" value="${c.fittingAllowancePct}" />
              </label>
              <label class="field">
                <span class="field-label">Hiệu suất bơm η <span class="hint" data-label="chiller.pumpEff">${fmt(c.pumpEff * 100, 0)}%</span></span>
                <input class="slider" type="range" min="0.45" max="0.85" step="0.01" data-bind="chiller.pumpEff" value="${c.pumpEff}" />
              </label>
            </div>
          </details>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderChillerResultsHtml(state)}
      </div>
    </div>
  `;
}
