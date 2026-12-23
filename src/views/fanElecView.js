import {
  IEC_MOTOR_KW,
  STARTER_TYPES,
  calculateFanElectrical,
} from '../calc/fanElectrical.js';
import { fmt } from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderFanElecResultsHtml(state) {
  const res = calculateFanElectrical(state.fanElec);
  const limitedLabel = res.limitedBy === 'voltage_drop' ? 'giới hạn bởi sụt áp' : 'theo dòng mang tải';

  return `
    <div class="result-hero">
      <div class="result-hero-top">
        <div>
          <div class="result-label">Dòng điện định mức (I<sub>đm</sub>)</div>
          <div class="result-primary">
            <span class="result-value">${fmt(res.ratedCurrentA, 1)}</span>
            <span class="result-unit">A</span>
          </div>
          <div class="result-alt">Motor ${fmt(res.motorKw, res.motorKw < 10 ? 2 : 1)} kW · P<sub>điện</sub> ${fmt(res.inputPowerKw, 2)} kW · S ${fmt(res.apparentKva, 2)} kVA</div>
        </div>
        <span class="status-chip ${res.status.level}">${escapeHtml(res.status.label)}</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <div class="kpi-label">Dòng khởi động</div>
          <div class="kpi-val">${fmt(res.startCurrentA, 0)}<small>A (${res.starter.startMultiplier}×)</small></div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">CB bảo vệ gợi ý</div>
          <div class="kpi-val">${res.breakerA}<small>A</small></div>
          <div class="kpi-label" style="margin-top:1px">${escapeHtml(res.breakerType)}</div>
        </div>
        <div class="kpi-item">
          <div class="kpi-label">Sụt áp (L=${fmt(res.lengthM, 0)}m)</div>
          <div class="kpi-val">${fmt(res.voltageDropPct, 2)}<small>%</small></div>
          <div class="kpi-label" style="margin-top:1px">${fmt(res.voltageDropV, 1)} V</div>
        </div>
      </div>

      <div class="callout ${res.status.level === 'ok' ? '' : res.status.level === 'warn' ? 'warn' : 'err'}">
        <div class="callout-title">Quy cách dây cấp nguồn (${limitedLabel})</div>
        <div class="callout-body">${escapeHtml(res.cableSpec)}</div>
        <div class="callout-note">Dòng cho phép I<sub>cp</sub> ≈ ${fmt(res.cableAmpacityA, 0)} A · Rơ-le nhiệt chỉnh quanh ${fmt(res.ratedCurrentA, 1)} A</div>
      </div>

      ${res.status.notes.length ? `
        <div class="callout ${res.status.level === 'ok' ? '' : 'warn'}" style="margin-top:8px">
          <div class="callout-title">Lưu ý kỹ thuật (${escapeHtml(res.starter.label)})</div>
          <div class="callout-note">${res.status.notes.map((n) => escapeHtml(n)).join(' · ')}</div>
        </div>
      ` : ''}
    </div>

    <div class="card mt-12">
      <div class="card-header">
        <span class="card-title">So sánh kiểu khởi động (chạm để chọn)</span>
        <span class="card-subtitle">Đề xuất: ${escapeHtml((STARTER_TYPES.find((s) => s.id === res.recommendedStarterId) || STARTER_TYPES[0]).short)}</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kiểu</th>
              <th>I<sub>kđ</sub> (A)</th>
              <th>Dải chuẩn</th>
              <th>Momen</th>
            </tr>
          </thead>
          <tbody>
            ${STARTER_TYPES.map((s) => {
              const disabled = res.phases === 1 && s.id === 'sd';
              const isSel = res.starter.id === s.id;
              const isRec = s.id === res.recommendedStarterId;
              const iStart = res.ratedCurrentA * s.startMultiplier;
              return `
                <tr class="${disabled ? '' : 'clickable'} ${isSel ? 'selected-row' : ''}" ${disabled ? 'style="opacity:0.45"' : `data-set-starter="${s.id}"`}>
                  <td><strong>${escapeHtml(s.short)}</strong>${isRec ? ' <span class="text-ok" style="font-size:0.65rem">●</span>' : ''}</td>
                  <td class="mono">${fmt(iStart, 0)} A</td>
                  <td>${escapeHtml(s.recRange)}</td>
                  <td>${escapeHtml(s.torquePct)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="btn-row mt-12 no-print">
      <button type="button" class="btn btn-primary" style="flex:1" data-action="save-fan-elec">
        ${icons.save.replace('<svg', '<svg width="16" height="16"')} Lưu vào hồ sơ
      </button>
      <button type="button" class="btn btn-secondary" style="flex:1" data-action="pull-pressure-to-elec">
        Lấy từ tab Tổn thất
      </button>
    </div>
  `;
}

export function renderFanElecView(state) {
  const f = state.fanElec;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Điện quạt &amp; Dây nguồn</h1>
        <p class="page-desc">Tính công suất điện, dòng I<sub>đm</sub>, tiết diện dây, CB &amp; kiểu khởi động (TCVN 7447)</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="seg-control" role="tablist" aria-label="Cách nhập công suất">
            <button type="button" class="seg-btn ${f.mode === 'motor' ? 'active' : ''}" data-set-fe-mode="motor">Chọn kW Motor</button>
            <button type="button" class="seg-btn ${f.mode === 'airflow' ? 'active' : ''}" data-set-fe-mode="airflow">Từ L/s &amp; Pa</button>
          </div>

          <div class="field-grid mt-12">
            <label class="field span-2">
              <span class="field-label">Tên quạt / Ký hiệu tủ</span>
              <div class="input-wrap">
                <input type="text" data-bind="fanElec.name" value="${escapeHtml(f.name)}" placeholder="VD: Quạt cấp khí tươi FAF-01" />
              </div>
            </label>

            ${f.mode === 'motor' ? `
              <label class="field span-2">
                <span class="field-label">Công suất động cơ (kW chuẩn IEC)</span>
                <div class="input-wrap">
                  <select data-bind="fanElec.motorKw" data-action-change="feMotorKw">
                    ${IEC_MOTOR_KW.map((kw) => `
                      <option value="${kw}" ${Number(f.motorKw) === kw ? 'selected' : ''}>${kw} kW (~${fmt(kw / 0.7457, 1)} HP)</option>
                    `).join('')}
                  </select>
                </div>
              </label>
            ` : `
              <label class="field">
                <span class="field-label">Lưu lượng gió</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="10" min="10" data-bind="fanElec.airflowLs" value="${f.airflowLs}" />
                  <span class="input-suffix">L/s</span>
                </div>
              </label>
              <label class="field">
                <span class="field-label">Cột áp tĩnh ESP</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="10" min="20" data-bind="fanElec.pressurePa" value="${f.pressurePa}" />
                  <span class="input-suffix">Pa</span>
                </div>
              </label>
            `}

            <label class="field">
              <span class="field-label">Nguồn điện</span>
              <div class="input-wrap">
                <select data-bind="fanElec.phases" data-action-change="fePhases">
                  <option value="3" ${Number(f.phases) === 3 ? 'selected' : ''}>3 pha — 380V / 50Hz</option>
                  <option value="1" ${Number(f.phases) === 1 ? 'selected' : ''}>1 pha — 220V / 50Hz</option>
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Kiểu khởi động</span>
              <div class="input-wrap">
                <select data-bind="fanElec.starterId" data-action-change="rerender">
                  ${STARTER_TYPES.map((s) => `
                    <option value="${s.id}" ${f.starterId === s.id ? 'selected' : ''}>${escapeHtml(s.label)}</option>
                  `).join('')}
                </select>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Chiều dài tuyến cáp</span>
              <div class="input-wrap">
                <input type="number" inputmode="decimal" step="5" min="1" max="300" data-bind="fanElec.lengthM" value="${f.lengthM}" />
                <span class="input-suffix">m</span>
              </div>
            </label>

            <label class="field">
              <span class="field-label">Vật liệu lõi cáp</span>
              <div class="input-wrap">
                <select data-bind="fanElec.conductor">
                  <option value="cu" ${f.conductor === 'cu' ? 'selected' : ''}>Đồng (Cu/XLPE/PVC)</option>
                  <option value="al" ${f.conductor === 'al' ? 'selected' : ''}>Nhôm (Al/XLPE/PVC)</option>
                </select>
              </div>
            </label>

            <label class="field span-2" style="flex-direction:row;align-items:center;gap:8px;padding:4px 0;cursor:pointer">
              <input type="checkbox" data-bind-check="fanElec.isFireRated" ${f.isFireRated ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent)" />
              <span style="font-size:0.8rem;font-weight:600;color:var(--ink-primary)">Quạt hút khói / tăng áp PCCC (dùng cáp chống cháy FR)</span>
            </label>
          </div>

          <details class="adv-panel">
            <summary>Thông số nâng cao (cos φ, η motor, sụt áp ΔU%)</summary>
            <div class="adv-body field-grid">
              <label class="field">
                <span class="field-label">Hệ số công suất cos φ</span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.01" min="0.65" max="0.98" data-bind="fanElec.cosPhi" value="${f.cosPhi}" />
                </div>
              </label>

              <label class="field">
                <span class="field-label">Hiệu suất motor η<sub>m</sub></span>
                <div class="input-wrap">
                  <input type="number" inputmode="decimal" step="0.01" min="0.65" max="0.96" data-bind="fanElec.motorEff" value="${f.motorEff}" />
                </div>
              </label>

              <label class="field span-2">
                <span class="field-label">Sụt áp cho phép tối đa <span class="hint" data-label="fanElec.maxDropPct">${f.maxDropPct}%</span></span>
                <input class="slider" type="range" min="1" max="5" step="0.5" data-bind="fanElec.maxDropPct" value="${f.maxDropPct}" />
              </label>
            </div>
          </details>
        </div>
      </div>

      <div class="sticky-col" data-role="results">
        ${renderFanElecResultsHtml(state)}
      </div>
    </div>
  `;
}
