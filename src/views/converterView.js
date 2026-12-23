import { CONVERTER_CATEGORIES, convertCategoryValue } from '../calc/converter.js';
import { fmt } from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderConverterResultsHtml(state) {
  const cv = state.converter;
  const { category, results } = convertCategoryValue(cv.categoryId, cv.value, cv.fromUnit);

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">Kết quả quy đổi — ${escapeHtml(category.label)}</span>
        <span class="card-subtitle">Chạm để sao chép</span>
      </div>
      <div class="breakdown-list">
        ${results.map((r) => {
          const isSrc = r.id === cv.fromUnit;
          const formatted = fmt(r.value, r.decimals);
          const copyText = `${r.value.toFixed(r.decimals)} ${r.sym}`;
          return `
            <button
              type="button"
              class="breakdown-row"
              data-copy-text="${escapeHtml(copyText)}"
              style="width:100%;text-align:left;padding:9px 10px;border-radius:var(--radius-sm);background:${isSrc ? 'var(--accent-soft)' : 'var(--bg-input)'};border:1px solid ${isSrc ? 'color-mix(in srgb, var(--accent) 45%, transparent)' : 'var(--border-hairline)'}"
            >
              <span class="breakdown-name" style="flex-direction:column;align-items:flex-start;gap:1px">
                <span style="font-weight:700;color:var(--ink-primary);font-size:0.82rem">${escapeHtml(r.sym)}</span>
                <span style="font-size:0.68rem;color:var(--ink-muted)">${escapeHtml(r.label)}</span>
              </span>
              <span class="breakdown-val" style="display:flex;align-items:center;gap:6px;font-size:0.95rem">
                ${formatted}
                ${icons.copy.replace('<svg', '<svg width="14" height="14" style="color:var(--ink-muted)"')}
              </span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderConverterView(state) {
  const cv = state.converter;
  const cat = CONVERTER_CATEGORIES.find((c) => c.id === cv.categoryId) || CONVERTER_CATEGORIES[0];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Đổi đơn vị HVAC</h1>
        <p class="page-desc">Quy đổi nhanh lưu lượng gió, nước, công suất lạnh, áp suất, vận tốc &amp; nhiệt độ</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Nhóm đại lượng</span>
          </div>
          <div class="chip-row" role="group" aria-label="Nhóm đơn vị">
            ${CONVERTER_CATEGORIES.map((c) => `
              <button type="button" class="chip ${c.id === cat.id ? 'active' : ''}" data-set-conv-cat="${c.id}">
                ${escapeHtml(c.label)}
              </button>
            `).join('')}
          </div>

          <div class="field-grid mt-12">
            <label class="field">
              <span class="field-label">Giá trị cần đổi</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="any" data-bind="converter.value" value="${cv.value}" />
              </div>
            </label>

            <label class="field">
              <span class="field-label">Đơn vị gốc</span>
              <div class="input-wrap">
                <select data-bind="converter.fromUnit" data-action-change="rerender">
                  ${cat.units.map((u) => `
                    <option value="${u.id}" ${cv.fromUnit === u.id ? 'selected' : ''}>${escapeHtml(u.sym)} — ${escapeHtml(u.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>
          </div>

          ${cat.presets?.length ? `
            <div class="chip-row mt-12" role="group" aria-label="Giá trị nhanh">
              ${cat.presets.map((p) => `
                <button type="button" class="chip" data-conv-preset-val="${p.val}" data-conv-preset-unit="${p.unit}">
                  ${escapeHtml(p.label)}
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderConverterResultsHtml(state)}
      </div>
    </div>
  `;
}
