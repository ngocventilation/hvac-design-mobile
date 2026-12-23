import {
  DUCT_MATERIALS,
  DUCT_SYSTEM_TARGETS,
  sizeDuct,
} from '../calc/ductSizing.js';
import {
  FACTORS,
  fmt,
  formatAirflow,
  formatDimMm,
  formatFrictionRate,
  formatLength,
  formatVelocity,
  formatWeight,
} from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function renderDuctCrossSectionSvg(active, sys) {
  const strokeColor = 'var(--accent)';
  const fillSoft = 'var(--accent-soft)';
  const textColor = 'var(--ink-primary)';
  const dimColor = 'var(--ink-secondary)';

  if (active.shape === 'round') {
    const dLabel = formatDimMm(active.diameterMm, sys);
    return `
      <svg viewBox="0 0 280 148" role="img" aria-label="Mặt cắt ống gió tròn">
        <!-- Centerlines -->
        <line x1="78" y1="74" x2="202" y2="74" stroke="var(--border-strong)" stroke-dasharray="4 3" stroke-width="1"/>
        <line x1="140" y1="12" x2="140" y2="136" stroke="var(--border-strong)" stroke-dasharray="4 3" stroke-width="1"/>
        <!-- Duct circle -->
        <circle cx="140" cy="74" r="46" fill="${fillSoft}" stroke="${strokeColor}" stroke-width="3"/>
        <circle cx="140" cy="74" r="41" fill="none" stroke="${strokeColor}" stroke-opacity="0.3" stroke-width="1"/>
        <!-- Diameter arrow -->
        <line x1="96" y1="74" x2="184" y2="74" stroke="${dimColor}" stroke-width="1.2"/>
        <polygon points="94,74 101,70.5 101,77.5" fill="${dimColor}"/>
        <polygon points="186,74 179,70.5 179,77.5" fill="${dimColor}"/>
        <rect x="108" y="61" width="64" height="24" rx="5" fill="var(--bg-surface)" stroke="var(--border-hairline)" stroke-width="1"/>
        <text x="140" y="77" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="${textColor}">Ø${dLabel.value}${dLabel.unit}</text>
      </svg>
    `;
  }

  // Proportional rectangle scaled smoothly inside box (max 180 x 84)
  const w = active.widthMm;
  const h = active.heightMm;
  const maxDim = Math.max(w, h);
  const scale = Math.min(176 / w, 82 / h);
  const rw = Math.max(46, w * scale);
  const rh = Math.max(28, h * scale);
  const x = (280 - rw) / 2;
  const y = (140 - rh) / 2;
  const wFmt = formatDimMm(w, sys);
  const hFmt = formatDimMm(h, sys);
  const ar = fmt(active.aspectRatio, 2);

  return `
    <svg viewBox="0 0 280 148" role="img" aria-label="Mặt cắt ống gió vuông">
      <!-- Duct body -->
      <rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="3" fill="${fillSoft}" stroke="${strokeColor}" stroke-width="2.6"/>
      <!-- Cross-break lines -->
      <line x1="${x + 4}" y1="${y + 4}" x2="${x + rw - 4}" y2="${y + rh - 4}" stroke="${strokeColor}" stroke-opacity="0.22" stroke-width="1"/>
      <line x1="${x + rw - 4}" y1="${y + 4}" x2="${x + 4}" y2="${y + rh - 4}" stroke="${strokeColor}" stroke-opacity="0.22" stroke-width="1"/>
      <!-- Center badge -->
      <text x="140" y="${y + rh / 2 + 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="${textColor}">${ar}:1</text>

      <!-- Width dimension (bottom) -->
      <line x1="${x}" y1="${y + rh + 13}" x2="${x + rw}" y2="${y + rh + 13}" stroke="${dimColor}" stroke-width="1.2"/>
      <line x1="${x}" y1="${y + rh + 4}" x2="${x}" y2="${y + rh + 17}" stroke="${dimColor}" stroke-width="1"/>
      <line x1="${x + rw}" y1="${y + rh + 4}" x2="${x + rw}" y2="${y + rh + 17}" stroke="${dimColor}" stroke-width="1"/>
      <text x="140" y="${y + rh + 26}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="${textColor}">W = ${wFmt.value} ${wFmt.unit}</text>

      <!-- Height dimension (left) -->
      <line x1="${x - 13}" y1="${y}" x2="${x - 13}" y2="${y + rh}" stroke="${dimColor}" stroke-width="1.2"/>
      <line x1="${x - 4}" y1="${y}" x2="${x - 17}" y2="${y}" stroke="${dimColor}" stroke-width="1"/>
      <line x1="${x - 4}" y1="${y + rh}" x2="${x - 17}" y2="${y + rh}" stroke="${dimColor}" stroke-width="1"/>
      <text x="${x - 20}" y="${y + rh / 2 + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="${textColor}">H=${hFmt.value}</text>
      <text x="140" y="14" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="9.5" font-weight="600" fill="${dimColor}">Tỷ lệ cạnh ${maxDim > 0 ? `${wFmt.value} × ${hFmt.value} ${wFmt.unit}` : ''}</text>
    </svg>
  `;
}

export function renderDuctResultsHtml(state) {
  const sys = state.unitSystem;
  const res = sizeDuct(state.duct);
  const act = res.active;
  const vel = formatVelocity(act.velocityMs, sys);
  const fric = formatFrictionRate(act.frictionPaPerM, sys);
  const de = formatDimMm(act.equivalentDiameterMm, sys);
  const statusCls = res.status.level;

  let mainVal;
  let mainUnit;
  if (act.shape === 'round') {
    const dFmt = formatDimMm(act.diameterMm, sys);
    mainVal = `Ø${dFmt.value}`;
    mainUnit = dFmt.unit;
  } else {
    const wFmt = formatDimMm(act.widthMm, sys);
    const hFmt = formatDimMm(act.heightMm, sys);
    mainVal = `${wFmt.value}×${hFmt.value}`;
    mainUnit = wFmt.unit;
  }

  const dpLenPa = res.totalPressureDropPa;
  const dpFmt = sys === 'IP'
    ? `${fmt(dpLenPa * FACTORS.PA_TO_INWG, 3)}<small>inWG</small>`
    : `${fmt(dpLenPa, 1)}<small>Pa</small>`;
  const wtFmt = formatWeight(res.totalWeightKg, sys);

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Kích thước ống gió tiêu chuẩn</div>
          <div class="result-primary">
            <span class="result-value">${mainVal}</span>
            <span class="result-unit">${mainUnit}</span>
          </div>
          <div class="result-alt">Đường kính tương đương De = ${de.value} ${de.unit} · Tiết diện ${fmt(act.areaM2, 3)} m²</div>
        </div>
        <span class="status-chip ${statusCls}">${escapeHtml(res.status.headline)}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Vận tốc gió</div>
          <div class="kpi-val">${vel.value}<small>${vel.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Tổn thất ma sát</div>
          <div class="kpi-val">${fric.value}<small>${fric.unit}</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Độ dày tôn</div>
          <div class="kpi-val">${fmt(act.thicknessMm, 2)}<small>mm</small></div>
        </div>
      </div>

      <div class="diagram-box">
        ${renderDuctCrossSectionSvg(act, sys)}
      </div>

      <div class="callout ${statusCls === 'ok' ? '' : statusCls === 'warn' ? 'warn' : 'err'}">
        <div class="callout-title">Đánh giá vận tốc &amp; tỷ lệ cạnh</div>
        <div class="callout-note">${res.status.issues.map((m) => escapeHtml(m)).join(' · ')}</div>
      </div>

      ${state.duct.ductLengthM > 0 ? `
        <div class="kpi-strip">
          <div class="kpi-item">
            <div class="kpi-label">Tổn thất đoạn thẳng</div>
            <div class="kpi-val">${dpFmt}</div>
          </div>
          <div class="kpi-item">
            <div class="kpi-label">Diện tích tôn</div>
            <div class="kpi-val">${fmt(res.totalSheetAreaM2, 1)}<small>m²</small></div>
          </div>
          <div class="kpi-item">
            <div class="kpi-label">Khối lượng tôn</div>
            <div class="kpi-val">${wtFmt.value}<small>${wtFmt.unit}</small></div>
            <div class="kpi-label" style="margin-top:1px">${res.sectionCount1180} đốt (1180 mm)</div>
          </div>
        </div>
      ` : ''}
    </div>

    ${res.alternatives.length ? `
      <div class="card mt-12">
        <div class="card-header">
          <span class="card-title">Phương án ống vuông tương đương</span>
          <span class="card-subtitle">Chạm để dùng tính tổn thất</span>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>W × H (${sys === 'IP' ? 'in' : 'mm'})</th>
                <th>Tỷ lệ</th>
                <th>v (${sys === 'IP' ? 'FPM' : 'm/s'})</th>
                <th>ΔP/L (${sys === 'IP' ? 'inWG/100ft' : 'Pa/m'})</th>
              </tr>
            </thead>
            <tbody>
              ${res.alternatives.map((alt) => {
                const isSel = act.shape === 'rect' && alt.widthMm === act.widthMm && alt.heightMm === act.heightMm;
                const wF = formatDimMm(alt.widthMm, sys);
                const hF = formatDimMm(alt.heightMm, sys);
                const vF = formatVelocity(alt.velocityMs, sys);
                const fF = formatFrictionRate(alt.frictionPaPerM, sys);
                return `
                  <tr class="clickable ${isSel ? 'selected-row' : ''}" data-pick-duct-w="${alt.widthMm}" data-pick-duct-h="${alt.heightMm}">
                    <td class="mono"><strong>${wF.value} × ${hF.value}</strong></td>
                    <td class="mono">${fmt(alt.aspectRatio, 1)}:1</td>
                    <td class="mono">${vF.value}</td>
                    <td class="mono">${fF.value}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary" style="flex:1" data-action="save-duct">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu vào hồ sơ
      </button>
      <button type="button" class="btn btn-secondary" style="flex:1" data-action="send-to-pressure">
        Tính tổn thất áp ${icons.arrowRight.replace('<svg', '<svg width="16" height="16"')}
      </button>
    </div>
  `;
}

export function renderDuctView(state) {
  const d = state.duct;
  const sys = state.unitSystem;
  const flowVal = sys === 'IP'
    ? Math.round(d.airflowM3h * FACTORS.M3H_TO_CFM)
    : Math.round(d.airflowM3h * FACTORS.M3H_TO_LS);
  const flowHint = sys === 'IP'
    ? `${fmt(d.airflowM3h * FACTORS.M3H_TO_LS, 1)} L/s`
    : `${fmt(d.airflowM3h, 0)} m³/h`;
  const fricVal = sys === 'IP' ? +(d.targetFrictionPaM * FACTORS.PA_M_TO_INWG_100FT).toFixed(3) : d.targetFrictionPaM;
  const velVal = sys === 'IP' ? Math.round(d.targetVelocityMs * FACTORS.MS_TO_FPM) : d.targetVelocityMs;
  const maxHVal = d.maxHeightMm > 0 ? (sys === 'IP' ? +(d.maxHeightMm * FACTORS.MM_TO_IN).toFixed(1) : d.maxHeightMm) : 0;
  const lenVal = sys === 'IP' ? +(d.ductLengthM * FACTORS.M_TO_FT).toFixed(1) : d.ductLengthM;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tính kích thước ống gió</h1>
        <p class="page-desc">Darcy-Weisbach &amp; Colebrook-White · Tôn mạ kẽm tiêu chuẩn đốt 1180 mm</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="seg-control" role="tablist" aria-label="Hình dạng ống gió">
            <button type="button" class="seg-btn ${d.shape === 'rect' ? 'active' : ''}" data-set-duct-shape="rect">Ống chữ nhật</button>
            <button type="button" class="seg-btn ${d.shape === 'round' ? 'active' : ''}" data-set-duct-shape="round">Ống tròn xoắn</button>
          </div>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên tuyến ống</span>
              <div class="input-wrap">
                <input type="text" data-bind="duct.runName" value="${escapeHtml(d.runName)}" placeholder="VD: Ống cấp trục chính SA-01" />
              </div>
            </label>

            <label class="field span-2">
              <span class="field-label">
                Lưu lượng gió
                <span class="hint" data-label="duct.airflowM3h">${flowHint}</span>
              </span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="${sys === 'IP' ? 50 : 10}" min="5" data-bind="duct.airflowM3h" data-unit="airflow_ls" value="${flowVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'CFM' : 'L/s'}</span>
              </div>
              <input class="slider" type="range" min="${sys === 'IP' ? 60 : 20}" max="${sys === 'IP' ? 12000 : 5500}" step="${sys === 'IP' ? 50 : 10}" data-bind="duct.airflowM3h" data-unit="airflow_ls" value="${Math.min(sys === 'IP' ? 12000 : 5500, flowVal)}" />
            </label>

            <label class="field">
              <span class="field-label">Hệ thống ống gió</span>
              <div class="input-wrap">
                <select data-bind="duct.systemType" data-action-change="ductSystem">
                  ${Object.entries(DUCT_SYSTEM_TARGETS).map(([k, s]) => `
                    <option value="${k}" ${d.systemType === k ? 'selected' : ''}>${escapeHtml(s.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Phương pháp tính</span>
              <div class="input-wrap">
                <select data-bind="duct.method" data-action-change="rerender">
                  <option value="friction" ${d.method === 'friction' ? 'selected' : ''}>Ma sát đều (Equal Friction)</option>
                  <option value="velocity" ${d.method === 'velocity' ? 'selected' : ''}>Theo vận tốc (Velocity)</option>
                </select>
              </div>
            </label>

            ${d.method === 'friction' ? `
              <label class="field">
                <span class="field-label">Ma sát mục tiêu</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="${sys === 'IP' ? 0.01 : 0.1}" min="0.05" data-bind="duct.targetFrictionPaM" data-unit="friction" value="${fricVal}" />
                  <span class="input-suffix">${sys === 'IP' ? 'inWG/100ft' : 'Pa/m'}</span>
                </div>
              </label>
            ` : `
              <label class="field">
                <span class="field-label">Vận tốc mục tiêu</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="${sys === 'IP' ? 50 : 0.5}" min="1" data-bind="duct.targetVelocityMs" data-unit="velocity" value="${velVal}" />
                  <span class="input-suffix">${sys === 'IP' ? 'FPM' : 'm/s'}</span>
                </div>
              </label>
            `}

            <label class="field">
              <span class="field-label">Vật liệu / Độ nhám</span>
              <div class="input-wrap">
                <select data-bind="duct.materialId">
                  ${DUCT_MATERIALS.map((m) => `
                    <option value="${m.id}" ${d.materialId === m.id ? 'selected' : ''}>${escapeHtml(m.label)} (${m.roughnessMm} mm)</option>
                  `).join('')}
                </select>
              </div>
            </label>

            ${d.shape === 'rect' ? `
              <label class="field">
                <span class="field-label">Khống chế cao H max <span class="hint">0 = tự động</span></span>
                <div class="input-wrap">
                  <input type="number" inputmode="numeric" step="${sys === 'IP' ? 1 : 50}" min="0" data-bind="duct.maxHeightMm" data-unit="mm" value="${maxHVal}" />
                  <span class="input-suffix">${sys === 'IP' ? 'in' : 'mm'}</span>
                </div>
              </label>
            ` : ''}

            <label class="field">
              <span class="field-label">Chiều dài ước tính BOQ</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="1" min="0" data-bind="duct.ductLengthM" data-unit="length" value="${lenVal}" />
                <span class="input-suffix">${sys === 'IP' ? 'ft' : 'm'}</span>
              </div>
            </label>
          </div>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderDuctResultsHtml(state)}
      </div>
    </div>
  `;
}
