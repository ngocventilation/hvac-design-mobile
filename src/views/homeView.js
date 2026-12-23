import { icons } from '../ui/icons.js';

export const TOOL_GROUPS = [
  {
    title: 'Tính toán Gió & Nhiệt',
    items: [
      { id: 'cooling', name: 'Tải lạnh', sub: 'kW · BTU/h · RT · SHR', icon: icons.snow, tone: 'cool', kw: 'tai lanh nhiet cooling load kw btu rt' },
      { id: 'duct', name: 'Ống gió', sub: 'Input L/s · SVG · 1180mm', icon: icons.duct, tone: 'accent', kw: 'ong gio duct sizing ls m3h ton' },
      { id: 'pressure', name: 'Tổn thất áp', sub: 'ESP · Co tê · Motor', icon: icons.gauge, tone: 'heat', kw: 'ton that ap suat esp pressure drop' },
      { id: 'vent', name: 'Gió tươi & ACH', sub: 'TCVN 5687 · Miệng gió', icon: icons.wind, tone: 'latent', kw: 'gio tuoi thong gio ach ventilation' },
      { id: 'outlet', name: 'Miệng gió', sub: 'Throw · ΔP · Độ ồn NC', icon: icons.outlet, tone: 'accent', kw: 'mieng gio sag rag slot jet throw nc on' },
      { id: 'air', name: 'Không khí ẩm', sub: 'DB · WB · DP · I-d', icon: icons.thermo, tone: 'cool', kw: 'khong khi am psychrometric enthalpy db wb dp rh' },
    ],
  },
  {
    title: 'Thiết bị, Nước & Điện',
    items: [
      { id: 'vrv', name: 'FCU VRV Daikin', sub: 'Mã máy · Ống mềm · SAG', icon: icons.unit, tone: 'accent', kw: 'fcu vrv daikin fxsq fxdq fxmq fxfq ong mem' },
      { id: 'fanElec', name: 'Điện quạt', sub: 'kW · Dây nguồn · Y-Δ/VFD', icon: icons.bolt, tone: 'heat', kw: 'dien quat day cap nguon mcb dol soft vfd pccc' },
      { id: 'chiller', name: 'Ống Chiller', sub: 'SCH40 · PPR · mH₂O', icon: icons.droplet, tone: 'latent', kw: 'ong nuoc chiller sch40 ppr dong bom' },
      { id: 'pump', name: 'Bơm nước lạnh', sub: 'TDH · Motor · NPSHa', icon: icons.pump, tone: 'cool', kw: 'bom nuoc lanh tdh cot ap npsh chiller thap' },
    ],
  },
  {
    title: 'Tiện ích & Hồ sơ',
    items: [
      { id: 'converter', name: 'Đổi đơn vị', sub: '7 nhóm đại lượng HVAC', icon: icons.swap, tone: 'accent', kw: 'doi don vi converter cfm gpm inwg' },
      { id: 'projects', name: 'Hồ sơ BOQ', sub: 'CSV Excel · PDF · JSON', icon: icons.folder, tone: 'cool', kw: 'ho so du an boq csv pdf json' },
    ],
  },
];

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function renderHomeView(state) {
  const entryCount = state.entries?.length || 0;
  const savedLabel = entryCount > 0 ? `${entryCount} hạng mục đã lưu` : 'Offline · SI / Imperial';

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Bộ công cụ thiết kế HVAC</h1>
        <p class="page-desc">Chọn nhanh phân hệ tính toán theo TCVN 5687 &amp; ASHRAE · ${savedLabel}</p>
      </div>
    </div>

    <div class="hub-search input-wrap">
      <span class="hub-search-icon">${icons.search.replace('<svg', '<svg width="16" height="16"')}</span>
      <input type="search" id="hub-search-input" placeholder="Tìm nhanh: ống gió, chiller, dây nguồn, VRV..." autocomplete="off" />
    </div>

    <div id="hub-groups">
      ${TOOL_GROUPS.map((g) => `
        <section class="hub-group" data-hub-group>
          <h2 class="hub-group-title">${escapeHtml(g.title)}</h2>
          <div class="hub-grid">
            ${g.items.map((t) => `
              <button
                type="button"
                class="tool-tile"
                data-nav="${t.id}"
                data-hub-item="${escapeHtml(`${t.name} ${t.sub} ${t.kw}`.toLowerCase())}"
              >
                <span class="tool-tile-icon tone-${t.tone}">${t.icon}</span>
                <span class="tool-tile-body">
                  <span class="tool-tile-name">${escapeHtml(t.name)}${t.id === 'projects' && entryCount > 0 ? ` <span class="tile-count">${entryCount}</span>` : ''}</span>
                  <span class="tool-tile-sub">${escapeHtml(t.sub)}</span>
                </span>
              </button>
            `).join('')}
          </div>
        </section>
      `).join('')}
    </div>

    <p class="hub-note">
      AirSpec HVAC là mã nguồn mở tự phát triển, áp dụng công thức vật lý mở (TCVN 5687, TCVN 7447, ASHRAE Fundamentals) với bộ icon &amp; giao diện thiết kế riêng.
    </p>
  `;
}
