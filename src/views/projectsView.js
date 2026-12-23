import {
  fmt,
  formatAirflow,
  formatPower,
  formatWeight,
} from '../calc/units.js';
import { icons } from '../ui/icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const TYPE_META = {
  cooling: { label: 'Tải lạnh', cls: 'cooling' },
  duct: { label: 'Ống gió', cls: 'duct' },
  pressure: { label: 'Cột áp ESP', cls: 'pressure' },
  vent: { label: 'Thông gió', cls: 'vent' },
  air: { label: 'Không khí', cls: 'air' },
  vrv: { label: 'VRV FCU', cls: 'duct' },
  fanElec: { label: 'Điện quạt', cls: 'pressure' },
  chiller: { label: 'Chiller', cls: 'vent' },
  pump: { label: 'Bơm nước', cls: 'duct' },
  outlet: { label: 'Miệng gió', cls: 'air' },
  ahuPau: { label: 'AHU / PAU', cls: 'cooling' },
};

export function renderProjectsView(state) {
  const sys = state.unitSystem;
  const entries = state.entries || [];

  const totalCoolingKw = entries
    .filter((e) => e.type === 'cooling')
    .reduce((acc, e) => acc + (e.metrics?.totalKw || 0), 0);

  const totalSheetM2 = entries
    .filter((e) => e.type === 'duct')
    .reduce((acc, e) => acc + (e.metrics?.sheetAreaM2 || 0), 0);

  const totalWeightKg = entries
    .filter((e) => e.type === 'duct')
    .reduce((acc, e) => acc + (e.metrics?.weightKg || 0), 0);

  const totalVentM3h = entries
    .filter((e) => e.type === 'vent')
    .reduce((acc, e) => acc + (e.metrics?.designFlowM3h || 0), 0);

  const pwrFmt = formatPower(totalCoolingKw, sys);
  const wtFmt = formatWeight(totalWeightKg, sys);
  const ventFmt = formatAirflow(totalVentM3h, sys);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Hồ sơ dự án &amp; BOQ</h1>
        <p class="page-desc">Lưu trữ hạng mục, tổng hợp công suất, xuất Excel (CSV), PDF &amp; JSON</p>
      </div>
    </div>

    <div class="calc-grid">
      <div>
        <div class="card">
          <div class="field-grid cols-1">
            <label class="field">
              <span class="field-label">Tên dự án / Công trình</span>
              <div class="input-wrap">
                <input type="text" data-bind="projectName" value="${escapeHtml(state.projectName)}" placeholder="VD: Tòa nhà VP Quận 1" />
              </div>
            </label>
          </div>

          <div class="kpi-strip">
            <div class="kpi-item">
              <div class="kpi-label">Tổng tải lạnh</div>
              <div class="kpi-val">${pwrFmt.value}<small>${pwrFmt.unit}</small></div>
            </div>
            <div class="kpi-item">
              <div class="kpi-label">Tổng tôn ống gió</div>
              <div class="kpi-val">${fmt(totalSheetM2, 1)}<small>m²</small></div>
            </div>
            <div class="kpi-item">
              <div class="kpi-label">Khối lượng tôn</div>
              <div class="kpi-val">${wtFmt.value}<small>${wtFmt.unit}</small></div>
            </div>
          </div>

          ${totalVentM3h > 0 ? `
            <div class="kpi-strip cols-2">
              <div class="kpi-item">
                <div class="kpi-label">Tổng gió tươi / hút thải</div>
                <div class="kpi-val">${ventFmt.value}<small>${ventFmt.unit}</small></div>
              </div>
              <div class="kpi-item">
                <div class="kpi-label">Số hạng mục đã lưu</div>
                <div class="kpi-val">${entries.length}<small>mục</small></div>
              </div>
            </div>
          ` : ''}

          <div class="btn-row mt-12 no-print">
            <button type="button" class="btn btn-primary" style="flex:1" data-action="export-csv" ${entries.length === 0 ? 'disabled' : ''}>
              ${icons.download.replace('<svg', '<svg width="16" height="16"')} Xuất CSV
            </button>
            <button type="button" class="btn btn-secondary" style="flex:1" data-action="print-report" ${entries.length === 0 ? 'disabled' : ''}>
              ${icons.print.replace('<svg', '<svg width="16" height="16"')} In / PDF
            </button>
            <button type="button" class="btn btn-secondary" data-action="copy-json" ${entries.length === 0 ? 'disabled' : ''} aria-label="Sao chép JSON">
              ${icons.copy.replace('<svg', '<svg width="16" height="16"')} JSON
            </button>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Danh sách hạng mục đã lưu (${entries.length})</span>
            ${entries.length > 0 ? `
              <button type="button" class="btn btn-danger btn-sm no-print" data-action="clear-entries">
                Xóa hết
              </button>
            ` : ''}
          </div>

          ${entries.length === 0 ? `
            <div class="empty-state">
              <strong>Chưa có hạng mục nào</strong>
              Tính xong ở tab <b>Tải lạnh</b>, <b>Ống gió</b>, <b>Tổn thất</b> hoặc <b>Gió tươi</b> rồi bấm <b>“Lưu vào hồ sơ”</b> để tổng hợp BOQ &amp; xuất báo cáo.
            </div>
          ` : entries.map((e) => {
            const meta = TYPE_META[e.type] || TYPE_META.cooling;
            return `
              <div class="entry-card">
                <div style="min-width:0">
                  <span class="entry-tag ${meta.cls}">${meta.label}</span>
                  <div class="entry-title">${escapeHtml(e.name)}</div>
                  <div class="entry-spec">${escapeHtml(e.summary)}</div>
                  ${e.detail ? `<div class="card-subtitle mt-8" style="margin-top:3px">${escapeHtml(e.detail)}</div>` : ''}
                </div>
                <button type="button" class="row-del-btn no-print" data-del-entry="${e.id}" aria-label="Xóa hạng mục">
                  ${icons.trash.replace('<svg', '<svg width="16" height="16"')}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}
