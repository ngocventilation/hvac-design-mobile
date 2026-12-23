import './styles/app.css';
import {
  CLIMATE_ZONES_VN,
  SPACE_PRESETS,
  calculateCoolingLoad,
} from './calc/coolingLoad.js';
import { DUCT_SYSTEM_TARGETS, sizeDuct } from './calc/ductSizing.js';
import { calculatePressureDrop } from './calc/pressureDrop.js';
import { VENTILATION_SPACES, calculateVentilation } from './calc/ventilation.js';
import { AIR_STATE_PRESETS, calculateAirProperties } from './calc/psychrometrics.js';
import { calculateVrvSelection, pickModelByCapacity } from './calc/daikinVrv.js';
import { calculateFanElectrical, defaultMotorEfficiency, recommendStarter } from './calc/fanElectrical.js';
import { CHILLER_PRESETS, sizeChillerPipe } from './calc/chillerPipe.js';
import { CONVERTER_CATEGORIES } from './calc/converter.js';
import { PUMP_LOOP_PRESETS, calculatePumpSizing } from './calc/chillerPump.js';
import { OUTLET_TYPES, calculateAirOutlet } from './calc/airOutlet.js';
import { AHU_PAU_PRESETS, calculateAhuPau } from './calc/ahuPau.js';
import { FACTORS, cToF, fmt } from './calc/units.js';
import { loadState, saveState } from './state/store.js';
import { icons } from './ui/icons.js';
import { renderCoolingResultsHtml, renderCoolingView } from './views/coolingView.js';
import { renderDuctResultsHtml, renderDuctView } from './views/ductView.js';
import { renderPressureResultsHtml, renderPressureView } from './views/pressureView.js';
import { renderVentResultsHtml, renderVentView } from './views/ventView.js';
import { renderAirResultsHtml, renderAirView } from './views/airView.js';
import { renderAhuPauResultsHtml } from './views/ahuPauSection.js';
import { renderVrvResultsHtml, renderVrvView } from './views/vrvView.js';
import { renderFanElecResultsHtml, renderFanElecView } from './views/fanElecView.js';
import { renderChillerResultsHtml, renderChillerView } from './views/chillerView.js';
import { renderConverterResultsHtml, renderConverterView } from './views/converterView.js';
import { renderPumpResultsHtml, renderPumpView } from './views/pumpView.js';
import { renderOutletResultsHtml, renderOutletView } from './views/outletView.js';
import { renderHomeView } from './views/homeView.js';
import { renderProjectsView } from './views/projectsView.js';

const state = loadState();
let toastTimer = null;

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#0d141b' : '#0d6e8a');
}

function showToast(msg) {
  let el = document.getElementById('toast-msg');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-msg';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function setNested(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function convertInputToSI(unitType, rawVal) {
  const n = Number(rawVal);
  if (!Number.isFinite(n)) return 0;

  if (unitType === 'airflow_ls') {
    return state.unitSystem === 'IP' ? n * FACTORS.CFM_TO_M3H : n * FACTORS.LS_TO_M3H;
  }
  if (unitType === 'airflow_ls_always') {
    return n * FACTORS.LS_TO_M3H;
  }

  if (state.unitSystem !== 'IP') return n;

  switch (unitType) {
    case 'area': return n * FACTORS.FT2_TO_M2;
    case 'length': return n * FACTORS.FT_TO_M;
    case 'mm': return n * FACTORS.IN_TO_MM;
    case 'airflow': return n * FACTORS.CFM_TO_M3H;
    case 'velocity': return n * FACTORS.FPM_TO_MS;
    case 'friction': return n / FACTORS.PA_M_TO_INWG_100FT;
    case 'temp': return (n - 32) * 5 / 9;
    default: return n;
  }
}

function updateLiveResultsOnly() {
  const root = document.querySelector('[data-role="results"]');
  if (!root) return;

  if (state.tab === 'cooling') {
    root.innerHTML = renderCoolingResultsHtml(state);
    const lbl = document.querySelector('[data-label="cooling.safetyFactorPct"]');
    if (lbl) lbl.textContent = `${state.cooling.safetyFactorPct}%`;
  } else if (state.tab === 'duct') {
    root.innerHTML = renderDuctResultsHtml(state);
    const lbl = document.querySelector('[data-label="duct.airflowM3h"]');
    if (lbl) {
      lbl.textContent = state.unitSystem === 'IP'
        ? `${fmt(state.duct.airflowM3h * FACTORS.M3H_TO_LS, 1)} L/s`
        : `${fmt(state.duct.airflowM3h, 0)} m³/h`;
    }
  } else if (state.tab === 'pressure') {
    root.innerHTML = renderPressureResultsHtml(state);
    const fLbl = document.querySelector('[data-label="pressure.fanEfficiency"]');
    if (fLbl) fLbl.textContent = `${fmt(state.pressure.fanEfficiency * 100, 0)}%`;
    const sLbl = document.querySelector('[data-label="pressure.safetyPct"]');
    if (sLbl) sLbl.textContent = `${state.pressure.safetyPct}%`;
    const qLbl = document.querySelector('[data-label="pressure.airflowM3h"]');
    if (qLbl) {
      qLbl.textContent = state.unitSystem === 'IP'
        ? `${fmt(state.pressure.airflowM3h, 0)} m³/h`
        : `${fmt(state.pressure.airflowM3h * FACTORS.M3H_TO_LS, 1)} L/s`;
    }
  } else if (state.tab === 'vent') {
    root.innerHTML = renderVentResultsHtml(state);
    const aLbl = document.querySelector('[data-label="vent.ach"]');
    if (aLbl) aLbl.textContent = `${state.vent.ach} /h`;
    const nLbl = document.querySelector('[data-label="vent.fanN2"]');
    if (nLbl) nLbl.textContent = `${state.vent.fanN2} RPM`;
  } else if (state.tab === 'air') {
    if (state.ahuPau?.subTab === 'ahu') {
      root.innerHTML = renderAhuPauResultsHtml(state);
      const fLbl = document.querySelector('[data-label="ahuPau.freshFlowM3h"]');
      if (fLbl) fLbl.textContent = `${fmt(state.ahuPau.freshFlowM3h, 0)} m³/h`;
      const sLbl = document.querySelector('[data-label="ahuPau.supplyFlowM3h"]');
      if (sLbl) sLbl.textContent = `${fmt(state.ahuPau.supplyFlowM3h, 0)} m³/h`;
      return;
    }
    root.innerHTML = renderAirResultsHtml(state);
    const tUnit = state.unitSystem === 'IP' ? '°F' : '°C';
    const dbLbl = document.querySelector('[data-label="air.dbC"]');
    if (dbLbl) dbLbl.textContent = `${state.unitSystem === 'IP' ? fmt(cToF(state.air.dbC), 1) : fmt(state.air.dbC, 1)} ${tUnit}`;
    const rhLbl = document.querySelector('[data-label="air.rh"]');
    if (rhLbl) rhLbl.textContent = `${fmt(state.air.rh, 0)}%`;
    const wbLbl = document.querySelector('[data-label="air.wbC"]');
    if (wbLbl) wbLbl.textContent = `${state.unitSystem === 'IP' ? fmt(cToF(state.air.wbC), 1) : fmt(state.air.wbC, 1)} ${tUnit}`;
    const dpLbl = document.querySelector('[data-label="air.dpC"]');
    if (dpLbl) dpLbl.textContent = `${state.unitSystem === 'IP' ? fmt(cToF(state.air.dpC), 1) : fmt(state.air.dpC, 1)} ${tUnit}`;
  } else if (state.tab === 'vrv') {
    root.innerHTML = renderVrvResultsHtml(state);
    const tLbl = document.querySelector('[data-label="vrv.targetKw"]');
    if (tLbl) tLbl.textContent = `${fmt(state.vrv.targetKw, 1)} kW (${fmt(state.vrv.targetKw * 3412.14, 0)} BTU/h)`;
  } else if (state.tab === 'fanElec') {
    root.innerHTML = renderFanElecResultsHtml(state);
    const dLbl = document.querySelector('[data-label="fanElec.maxDropPct"]');
    if (dLbl) dLbl.textContent = `${state.fanElec.maxDropPct}%`;
  } else if (state.tab === 'chiller') {
    root.innerHTML = renderChillerResultsHtml(state);
    const fLbl = document.querySelector('[data-label="chiller.fittingAllowancePct"]');
    if (fLbl) fLbl.textContent = `+${state.chiller.fittingAllowancePct}%`;
    const pLbl = document.querySelector('[data-label="chiller.pumpEff"]');
    if (pLbl) pLbl.textContent = `${fmt(state.chiller.pumpEff * 100, 0)}%`;
  } else if (state.tab === 'converter') {
    root.innerHTML = renderConverterResultsHtml(state);
  } else if (state.tab === 'pump') {
    root.innerHTML = renderPumpResultsHtml(state);
    const eLbl = document.querySelector('[data-label="pump.pumpEff"]');
    if (eLbl) eLbl.textContent = `${fmt(state.pump.pumpEff * 100, 0)}%`;
    const sLbl = document.querySelector('[data-label="pump.safetyPct"]');
    if (sLbl) sLbl.textContent = `${state.pump.safetyPct}%`;
  } else if (state.tab === 'outlet') {
    root.innerHTML = renderOutletResultsHtml(state);
  }
}

function renderNavBadge() {
  const badge = document.querySelector('.nav-badge');
  const navProj = document.querySelector('[data-nav="projects"]');
  if (!navProj) return;
  if (state.entries.length === 0) {
    badge?.remove();
    return;
  }
  if (badge) {
    badge.textContent = state.entries.length;
  } else {
    const span = document.createElement('span');
    span.className = 'nav-badge';
    span.textContent = state.entries.length;
    navProj.appendChild(span);
  }
}

function renderApp() {
  applyTheme();
  const app = document.getElementById('app');

  let viewHtml = '';
  if (state.tab === 'home') viewHtml = renderHomeView(state);
  else if (state.tab === 'cooling') viewHtml = renderCoolingView(state);
  else if (state.tab === 'duct') viewHtml = renderDuctView(state);
  else if (state.tab === 'pressure') viewHtml = renderPressureView(state);
  else if (state.tab === 'vent') viewHtml = renderVentView(state);
  else if (state.tab === 'air') viewHtml = renderAirView(state);
  else if (state.tab === 'vrv') viewHtml = renderVrvView(state);
  else if (state.tab === 'fanElec') viewHtml = renderFanElecView(state);
  else if (state.tab === 'chiller') viewHtml = renderChillerView(state);
  else if (state.tab === 'pump') viewHtml = renderPumpView(state);
  else if (state.tab === 'outlet') viewHtml = renderOutletView(state);
  else if (state.tab === 'converter') viewHtml = renderConverterView(state);
  else viewHtml = renderProjectsView(state);

  const isSubTool = !['home', 'duct', 'converter', 'projects'].includes(state.tab);
  const tabs = [
    { id: 'home', label: 'Công cụ', icon: icons.grid },
    { id: 'duct', label: 'Ống gió', icon: icons.duct },
    { id: 'converter', label: 'Đổi ĐV', icon: icons.swap },
    { id: 'projects', label: 'Hồ sơ', icon: icons.folder, badge: state.entries.length },
  ];

  app.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand">
            ${isSubTool
              ? `<button type="button" class="back-hub-btn" data-nav="home" aria-label="Quay lại danh mục công cụ">${icons.arrowLeft.replace('<svg', '<svg width="17" height="17"')}</button>`
              : `<img src="./icon.svg" alt="AirSpec HVAC" class="brand-mark" />`
            }
            <div class="brand-text">
              <span class="brand-title">AirSpec HVAC</span>
              <span class="brand-sub">TCVN 5687 · ASHRAE</span>
            </div>
          </div>
          <div class="topbar-actions">
            <div class="unit-toggle" role="group" aria-label="Hệ đơn vị">
              <button type="button" class="unit-btn ${state.unitSystem === 'SI' ? 'active' : ''}" data-unit-sys="SI">SI</button>
              <button type="button" class="unit-btn ${state.unitSystem === 'IP' ? 'active' : ''}" data-unit-sys="IP">IP</button>
            </div>
            <button type="button" class="icon-btn" data-action="toggle-theme" aria-label="Đổi giao diện sáng/tối">
              ${(state.theme === 'dark' ? icons.sun : icons.moon).replace('<svg', '<svg width="17" height="17"')}
            </button>
          </div>
        </div>
      </header>

      <main class="main-content">${viewHtml}</main>

      <nav class="bottom-nav" aria-label="Điều hướng chính">
        <div class="bottom-nav-inner">
          ${tabs.map((t) => {
            const isActive = t.id === 'home' ? (state.tab === 'home' || isSubTool) : state.tab === t.id;
            return `
            <button type="button" class="nav-item ${isActive ? 'active' : ''}" data-nav="${t.id}">
              ${t.icon}
              <span>${t.label}</span>
              ${t.badge ? `<span class="nav-badge">${t.badge}</span>` : ''}
            </button>
          `;
          }).join('')}
        </div>
      </nav>
    </div>
  `;
}

function addEntry(entry) {
  state.entries.unshift({
    id: `ent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  });
  saveState(state);
  renderNavBadge();
  showToast('Đã lưu vào hồ sơ dự án');
}

function exportCsv() {
  const header = ['STT', 'Hạng mục', 'Loại', 'Tóm tắt kỹ thuật', 'Chi tiết', 'Thời gian'];
  const rows = state.entries.map((e, idx) => [
    idx + 1,
    e.name,
    e.type.toUpperCase(),
    e.summary,
    e.detail || '',
    new Date(e.createdAt).toLocaleString('vi-VN'),
  ]);
  const csv = '\uFEFF' + [header, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (state.projectName || 'hvac-boq').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  a.href = url;
  a.download = `${slug || 'hvac'}-boq.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Đã tải xuống file CSV (Excel)');
}

function copyJson() {
  const payload = {
    source: 'AirSpec HVAC Mobile PWA',
    projectName: state.projectName,
    unitSystem: state.unitSystem,
    exportedAt: new Date().toISOString(),
    entries: state.entries,
  };
  navigator.clipboard?.writeText(JSON.stringify(payload, null, 2))
    .then(() => showToast('Đã sao chép JSON vào clipboard'))
    .catch(() => showToast('Trình duyệt không cho phép sao chép'));
}

// ==================== Event Delegation ====================

document.addEventListener('click', (e) => {
  const btn = e.target.closest('button, tr[data-pick-duct-w]');
  if (!btn) return;

  // Navigation
  if (btn.dataset.nav) {
    state.tab = btn.dataset.nav;
    saveState(state);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // Unit system
  if (btn.dataset.unitSys) {
    state.unitSystem = btn.dataset.unitSys;
    saveState(state);
    renderApp();
    showToast(state.unitSystem === 'SI' ? 'Chuyển sang hệ SI (kW, m³/h, mm, Pa)' : 'Chuyển sang hệ Imperial (BTU/h, CFM, in, inWG)');
    return;
  }

  // Space preset chip (Cooling Load)
  if (btn.dataset.presetSpace) {
    const preset = SPACE_PRESETS.find((p) => p.id === btn.dataset.presetSpace);
    if (preset) {
      state.cooling.spaceType = preset.id;
      state.cooling.lightingWm2 = preset.lightingWm2;
      state.cooling.equipmentWm2 = preset.equipmentWm2;
      state.cooling.indoorDB = preset.indoorTempC;
      state.cooling.indoorRH = preset.indoorRH;
      state.cooling.deltaTSupplyC = preset.deltaTSupplyC;
      state.cooling.occupants = Math.max(1, Math.round(state.cooling.area / preset.m2PerPerson));
      saveState(state);
      renderApp();
    }
    return;
  }

  // Air sub-tab toggle (Tra 1 điểm | Thiết kế AHU / PAU)
  if (btn.dataset.setAirSubtab) {
    state.ahuPau.subTab = btn.dataset.setAirSubtab;
    saveState(state);
    renderApp();
    return;
  }

  // AHU / PAU preset chip
  if (btn.dataset.presetAhu) {
    const pr = AHU_PAU_PRESETS.find((p) => p.id === btn.dataset.presetAhu);
    if (pr) {
      state.ahuPau = {
        ...state.ahuPau,
        ...pr,
        name: pr.label,
        subTab: 'ahu',
      };
      saveState(state);
      renderApp();
    }
    return;
  }

  // AHU / PAU system mode toggle (ahu | pau | pau_ahu)
  if (btn.dataset.setAhuSys) {
    state.ahuPau.systemMode = btn.dataset.setAhuSys;
    saveState(state);
    renderApp();
    return;
  }

  // Air properties preset chip
  if (btn.dataset.presetAir) {
    const preset = AIR_STATE_PRESETS.find((p) => p.id === btn.dataset.presetAir);
    if (preset) {
      const calc = calculateAirProperties({ mode: 'rh', dbC: preset.dbC, rh: preset.rh, pressureKpa: preset.pressureKpa });
      state.air.label = preset.label;
      state.air.mode = 'rh';
      state.air.dbC = preset.dbC;
      state.air.rh = preset.rh;
      state.air.wbC = +calc.wbC.toFixed(1);
      state.air.dpC = +calc.dpC.toFixed(1);
      state.air.pressureKpa = preset.pressureKpa;
      saveState(state);
      renderApp();
    }
    return;
  }

  // Air input mode toggle (DB+RH | DB+WB | DB+DP)
  if (btn.dataset.setAirMode) {
    const calc = calculateAirProperties(state.air);
    state.air.wbC = +calc.wbC.toFixed(1);
    state.air.dpC = +calc.dpC.toFixed(1);
    state.air.rh = Math.round(calc.rhPct);
    state.air.mode = btn.dataset.setAirMode;
    saveState(state);
    renderApp();
    return;
  }

  // Daikin VRV series switch
  if (btn.dataset.setVrvSeries) {
    const newSeries = btn.dataset.setVrvSeries;
    const picked = pickModelByCapacity(newSeries, state.vrv.targetKw);
    state.vrv.seriesId = newSeries;
    state.vrv.modelId = picked.id;
    state.vrv.branchCount = picked.flexBranches;
    saveState(state);
    renderApp();
    return;
  }

  // Pick specific Daikin VRV model from table
  if (btn.dataset.pickVrvModel) {
    state.vrv.modelId = btn.dataset.pickVrvModel;
    const calc = calculateVrvSelection(state.vrv);
    state.vrv.targetKw = calc.unit.kw;
    state.vrv.branchCount = calc.unit.flexBranches;
    saveState(state);
    renderApp();
    return;
  }

  // Fan Electrical input mode toggle
  if (btn.dataset.setFeMode) {
    state.fanElec.mode = btn.dataset.setFeMode;
    saveState(state);
    renderApp();
    return;
  }

  // Pick starter type from comparison table
  if (btn.dataset.setStarter) {
    state.fanElec.starterId = btn.dataset.setStarter;
    saveState(state);
    renderApp();
    return;
  }

  // Chiller preset chip
  if (btn.dataset.presetChiller) {
    const preset = CHILLER_PRESETS.find((p) => p.id === btn.dataset.presetChiller);
    if (preset) {
      state.chiller.mode = 'kw';
      state.chiller.coolingKw = preset.coolingKw;
      state.chiller.deltaTC = preset.deltaTC;
      state.chiller.lengthM = preset.lengthM;
      state.chiller.name = `Ống nước lạnh — ${preset.label}`;
      state.chiller.pickedDn = null;
      saveState(state);
      renderApp();
    }
    return;
  }

  // Chiller input mode toggle (kW | L/s)
  if (btn.dataset.setChMode) {
    const cur = sizeChillerPipe(state.chiller);
    state.chiller.coolingKw = +cur.coolingKw.toFixed(1);
    state.chiller.flowLs = +cur.flowLs.toFixed(2);
    state.chiller.mode = btn.dataset.setChMode;
    state.chiller.pickedDn = null;
    saveState(state);
    renderApp();
    return;
  }

  // Manual pipe DN pick from table
  if (btn.dataset.pickChillerDn) {
    state.chiller.pickedDn = btn.dataset.pickChillerDn;
    saveState(state);
    renderApp();
    return;
  }

  // Unit Converter category switch
  if (btn.dataset.setConvCat) {
    const cat = CONVERTER_CATEGORIES.find((c) => c.id === btn.dataset.setConvCat);
    if (cat) {
      state.converter.categoryId = cat.id;
      state.converter.value = cat.defaultVal;
      state.converter.fromUnit = cat.defaultUnit;
      saveState(state);
      renderApp();
    }
    return;
  }

  // Unit Converter preset chip
  if (btn.dataset.convPresetVal && btn.dataset.convPresetUnit) {
    state.converter.value = Number(btn.dataset.convPresetVal);
    state.converter.fromUnit = btn.dataset.convPresetUnit;
    saveState(state);
    renderApp();
    return;
  }

  // Tap-to-copy converted value
  if (btn.dataset.copyText) {
    const txt = btn.dataset.copyText;
    navigator.clipboard?.writeText(txt)
      .then(() => showToast(`Đã sao chép: ${txt}`))
      .catch(() => showToast(txt));
    return;
  }

  // Pump preset chip
  if (btn.dataset.presetPump) {
    const pr = PUMP_LOOP_PRESETS.find((x) => x.id === btn.dataset.presetPump);
    if (pr) {
      state.pump.systemType = pr.systemType;
      state.pump.pipeDropM = pr.pipeDropM;
      state.pump.evapDropM = pr.evapDropM;
      state.pump.coilDropM = pr.coilDropM;
      state.pump.valveDropM = pr.valveDropM;
      state.pump.miscDropM = pr.miscDropM;
      state.pump.staticHeadM = pr.staticHeadM;
      state.pump.safetyPct = pr.safetyPct;
      state.pump.name = pr.label;
      saveState(state);
      renderApp();
    }
    return;
  }

  // Pump input mode toggle (flow L/s | kW)
  if (btn.dataset.setPumpMode) {
    const cur = calculatePumpSizing(state.pump);
    state.pump.flowLs = +cur.flowLs.toFixed(2);
    state.pump.coolingKw = +cur.coolingKw.toFixed(0);
    state.pump.mode = btn.dataset.setPumpMode;
    saveState(state);
    renderApp();
    return;
  }

  // Duct shape toggle
  if (btn.dataset.setDuctShape) {
    state.duct.shape = btn.dataset.setDuctShape;
    saveState(state);
    renderApp();
    return;
  }

  // Pick alternative rectangular duct -> apply to pressure drop!
  if (btn.dataset.pickDuctW && btn.dataset.pickDuctH) {
    const w = Number(btn.dataset.pickDuctW);
    const h = Number(btn.dataset.pickDuctH);
    state.pressure.shape = 'rect';
    state.pressure.widthMm = w;
    state.pressure.heightMm = h;
    state.pressure.airflowM3h = Math.round(state.duct.airflowM3h);
    saveState(state);
    showToast(`Đã gán ống ${w}×${h} mm cho tab Tổn thất`);
    return;
  }

  // Pressure shape toggle
  if (btn.dataset.setPShape) {
    state.pressure.shape = btn.dataset.setPShape;
    saveState(state);
    renderApp();
    return;
  }

  // Fitting steppers & delete
  if (btn.dataset.fitInc) {
    const item = state.pressure.items.find((x) => x.id === btn.dataset.fitInc);
    if (item) {
      item.qty += 1;
      saveState(state);
      renderApp();
    }
    return;
  }
  if (btn.dataset.fitDec) {
    const item = state.pressure.items.find((x) => x.id === btn.dataset.fitDec);
    if (item) {
      item.qty = Math.max(1, item.qty - 1);
      saveState(state);
      renderApp();
    }
    return;
  }
  if (btn.dataset.fitDel) {
    state.pressure.items = state.pressure.items.filter((x) => x.id !== btn.dataset.fitDel);
    saveState(state);
    renderApp();
    return;
  }

  // Delete saved project entry
  if (btn.dataset.delEntry) {
    state.entries = state.entries.filter((x) => x.id !== btn.dataset.delEntry);
    saveState(state);
    renderApp();
    return;
  }

  // Actions
  const action = btn.dataset.action;
  if (!action) return;

  if (action === 'toggle-theme') {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState(state);
    renderApp();
  } else if (action === 'add-fitting') {
    const fid = state.pressure.addFittingId;
    const existing = state.pressure.items.find((x) => x.fittingId === fid);
    if (existing) existing.qty += 1;
    else state.pressure.items.push({ id: `fit_${Date.now()}`, fittingId: fid, qty: 1 });
    saveState(state);
    renderApp();
  } else if (action === 'send-to-duct') {
    const res = calculateCoolingLoad(state.cooling);
    state.duct.airflowM3h = Math.max(100, Math.round(res.supplyAirM3h / 50) * 50);
    state.duct.runName = `Ống cấp — ${state.cooling.roomName || 'Zone'}`;
    state.tab = 'duct';
    saveState(state);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    showToast('Đã chuyển lưu lượng gió sang tab Ống gió');
  } else if (action === 'send-to-pressure') {
    const res = sizeDuct(state.duct);
    state.pressure.airflowM3h = Math.round(state.duct.airflowM3h);
    state.pressure.shape = res.active.shape;
    if (res.active.shape === 'rect') {
      state.pressure.widthMm = res.active.widthMm;
      state.pressure.heightMm = res.active.heightMm;
    } else {
      state.pressure.diameterMm = res.active.diameterMm;
    }
    state.pressure.lengthM = Math.max(5, state.duct.ductLengthM || 20);
    state.pressure.runName = state.duct.runName;
    state.tab = 'pressure';
    saveState(state);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    showToast('Đã chuyển kích thước ống sang tab Tổn thất');
  } else if (action === 'vent-to-duct') {
    const res = calculateVentilation(state.vent);
    state.duct.airflowM3h = Math.max(100, Math.round(res.designFlowM3h / 50) * 50);
    state.duct.runName = `Gió tươi / Hút — ${state.vent.roomName || 'Zone'}`;
    state.tab = 'duct';
    saveState(state);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    showToast('Đã chuyển lưu lượng thông gió sang tab Ống gió');
  } else if (action === 'save-cooling') {
    const res = calculateCoolingLoad(state.cooling);
    addEntry({
      type: 'cooling',
      name: state.cooling.roomName || 'Phòng mới',
      summary: `${fmt(res.totalKw, 2)} kW | ${fmt(res.btuh, 0)} BTU/h | ${fmt(res.rt, 2)} RT | ${fmt(res.supplyAirM3h, 0)} m³/h`,
      detail: `${fmt(res.area, 0)} m² · ${res.recommendation.units}`,
      metrics: {
        totalKw: res.totalKw,
        btuh: res.btuh,
        rt: res.rt,
        supplyAirM3h: res.supplyAirM3h,
        freshAirM3h: res.freshAirM3h,
        shr: res.shr,
      },
    });
  } else if (action === 'save-duct') {
    const res = sizeDuct(state.duct);
    const a = res.active;
    const sizeText = a.shape === 'round' ? `Ø${a.diameterMm} mm` : `${a.widthMm}×${a.heightMm} mm`;
    const flowLs = res.airflowM3h * FACTORS.M3H_TO_LS;
    addEntry({
      type: 'duct',
      name: state.duct.runName || 'Tuyến ống mới',
      summary: `${sizeText} · ${fmt(flowLs, 0)} L/s (${fmt(res.airflowM3h, 0)} m³/h) · ${fmt(a.velocityMs, 2)} m/s · ${fmt(a.frictionPaPerM, 2)} Pa/m`,
      detail: `Tôn dày ${a.thicknessMm} mm · L=${state.duct.ductLengthM}m (${res.sectionCount1180} đốt 1180mm) · ${fmt(res.totalSheetAreaM2, 1)} m² / ${fmt(res.totalWeightKg, 1)} kg`,
      metrics: {
        sizeText,
        airflowM3h: res.airflowM3h,
        airflowLs: flowLs,
        velocityMs: a.velocityMs,
        frictionPaPerM: a.frictionPaPerM,
        lengthM: state.duct.ductLengthM,
        sheetAreaM2: res.totalSheetAreaM2,
        weightKg: res.totalWeightKg,
        sectionCount1180: res.sectionCount1180,
      },
    });
  } else if (action === 'save-vrv') {
    const res = calculateVrvSelection(state.vrv);
    const u = res.unit;
    const isCassette = u.series === 'FXFQ';
    addEntry({
      type: 'vrv',
      name: `${state.vrv.tag || 'FCU'} — ${u.model}`,
      summary: `${fmt(u.kw, 1)} kW (${u.hp} HP) | ${fmt(res.airflowLs, 0)} L/s (${fmt(res.airflowM3h, 0)} m³/h)`,
      detail: isCassette
        ? `Cassette 4 hướng · Ống đồng ${u.pipe}`
        : `${res.branchCount} × Ống mềm Ø${res.flexDiaMm} mm (tổng ${fmt(res.totalFlexM, 1)} m) · ${res.diffuser.label} cổ ${res.diffuser.sizeText} · Ống đồng ${u.pipe}`,
      metrics: {
        model: u.model,
        kw: u.kw,
        hp: u.hp,
        airflowLs: res.airflowLs,
        airflowM3h: res.airflowM3h,
        branchCount: res.branchCount,
        flexDiaMm: res.flexDiaMm,
        totalFlexM: res.totalFlexM,
      },
    });
  } else if (action === 'vrv-to-duct') {
    const res = calculateVrvSelection(state.vrv);
    state.duct.airflowM3h = Math.max(100, Math.round(res.airflowM3h / 36) * 36); // neat multiple of 10 L/s
    state.duct.runName = `Ống chính ${res.unit.model} (${state.vrv.tag || 'FCU'})`;
    state.tab = 'duct';
    saveState(state);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'instant' });
    showToast(`Đã chuyển ${fmt(res.airflowLs, 0)} L/s sang tab Ống gió`);
  } else if (action === 'save-pressure') {
    const res = calculatePressureDrop(state.pressure);
    addEntry({
      type: 'pressure',
      name: state.pressure.runName || 'Nhánh bất lợi nhất',
      summary: `ESP ${fmt(res.designTotalPa, 1)} Pa (${fmt(res.designTotalPa * FACTORS.PA_TO_INWG, 3)} inWG) · Motor ${fmt(res.motorInputKw, 2)} kW`,
      detail: `Lưu lượng ${fmt(state.pressure.airflowM3h, 0)} m³/h · ${state.pressure.items.length} loại phụ kiện`,
      metrics: {
        designTotalPa: res.designTotalPa,
        motorInputKw: res.motorInputKw,
        shaftPowerKw: res.shaftPowerKw,
      },
    });
  } else if (action === 'save-fan-elec') {
    const res = calculateFanElectrical(state.fanElec);
    addEntry({
      type: 'fanElec',
      name: state.fanElec.name || 'Quạt thông gió',
      summary: `${fmt(res.motorKw, res.motorKw < 10 ? 2 : 1)} kW (${res.phases}P/${res.voltageV}V) · Iđm ${fmt(res.ratedCurrentA, 1)} A · ${res.starter.short} · CB ${res.breakerA}A`,
      detail: `${res.cableSpec} · L=${fmt(res.lengthM, 0)}m · ΔU=${fmt(res.voltageDropPct, 2)}%`,
      metrics: {
        motorKw: res.motorKw,
        inputPowerKw: res.inputPowerKw,
        ratedCurrentA: res.ratedCurrentA,
        breakerA: res.breakerA,
        starter: res.starter.short,
        cableSpec: res.cableSpec,
        voltageDropPct: res.voltageDropPct,
      },
    });
  } else if (action === 'save-chiller') {
    const res = sizeChillerPipe(state.chiller);
    const a = res.active;
    addEntry({
      type: 'chiller',
      name: state.chiller.name || 'Ống nước lạnh Chiller',
      summary: `${a.dn} (${res.material.label}) · ${fmt(res.flowLs, 2)} L/s (${fmt(res.flowM3h, 1)} m³/h) · ${fmt(a.velocityMs, 2)} m/s`,
      detail: `${fmt(res.coolingKw, 1)} kW (${fmt(res.coolingRt, 1)} RT, ΔT ${res.deltaTC}°C) · ${fmt(a.frictionPaPerM, 0)} Pa/m · ${fmt(res.totalHeadM, 2)} mH₂O · Bảo ôn ${a.insulMm} mm`,
      metrics: {
        dn: a.dn,
        odMm: a.odMm,
        flowLs: res.flowLs,
        flowM3h: res.flowM3h,
        velocityMs: a.velocityMs,
        frictionPaPerM: a.frictionPaPerM,
        totalHeadM: res.totalHeadM,
        insulMm: a.insulMm,
      },
    });
  } else if (action === 'save-pump') {
    const res = calculatePumpSizing(state.pump);
    addEntry({
      type: 'pump',
      name: state.pump.name || 'Bơm nước lạnh',
      summary: `${fmt(res.flowLs, 2)} L/s (${fmt(res.flowM3h, 1)} m³/h) @ ${fmt(res.totalHeadM, 1)} mH₂O · Motor ${fmt(res.suggestedMotorKw, res.suggestedMotorKw < 10 ? 2 : 1)} kW`,
      detail: `${res.systemType === 'open' ? `Hệ hở · NPSHa ${fmt(res.npshAvailableM, 1)} m` : 'Hệ kín Chiller'} · ${fmt(res.totalHeadKpa, 1)} kPa (${fmt(res.totalHeadBar, 2)} bar)`,
      metrics: {
        flowLs: res.flowLs,
        totalHeadM: res.totalHeadM,
        shaftKw: res.shaftKw,
        suggestedMotorKw: res.suggestedMotorKw,
      },
    });
  } else if (action === 'pull-chiller-to-pump') {
    const res = sizeChillerPipe(state.chiller);
    state.pump.mode = 'flow';
    state.pump.flowLs = +res.flowLs.toFixed(2);
    state.pump.pipeDropM = +Math.max(2, res.totalHeadM * 2).toFixed(1);
    state.pump.name = `Bơm — ${state.chiller.name || 'CHW'}`;
    saveState(state);
    renderApp();
    showToast(`Đã lấy ${state.pump.flowLs} L/s từ tab Chiller`);
  } else if (action === 'save-outlet') {
    const res = calculateAirOutlet(state.outlet);
    addEntry({
      type: 'outlet',
      name: `${state.outlet.name || 'Miệng gió'} (${res.qty} cái)`,
      summary: `${res.sizeText} · ${fmt(res.flowLs, 1)} L/s mỗi cái · NC ${res.ncEstimate} · ΔP ${fmt(res.pressureDropPa, 1)} Pa`,
      detail: `${res.outlet.label} · ${res.faceText}${res.throwM > 0 ? ` · Throw ${fmt(res.throwM, 1)} m` : ''}`,
      metrics: {
        qty: res.qty,
        sizeText: res.sizeText,
        flowLs: res.flowLs,
        ncEstimate: res.ncEstimate,
        pressureDropPa: res.pressureDropPa,
      },
    });
  } else if (action === 'save-ahu-pau') {
    const res = calculateAhuPau(state.ahuPau);
    const isHeat = res.season === 'heating';
    const moist = isHeat ? `Tạo ẩm ${fmt(res.totalHumidifyKgH, 1)} kg/h` : `Ngưng ${fmt(res.totalCondensateKgH, 1)} kg/h`;
    addEntry({
      type: 'ahuPau',
      name: state.ahuPau.name || 'Chu trình AHU / PAU',
      summary: `${res.systemMode.toUpperCase().replace('_', '→')} · ${isHeat ? 'Sưởi' : 'Lạnh'} ${fmt(res.totalLoadKw, 2)} kW (${fmt(res.totalLoadRt, 1)} RT) · ${moist}`,
      detail: `OA ${fmt(res.freshFlowM3h / 3.6, 0)} L/s · Cấp ${fmt(res.supplyFlowM3h / 3.6, 0)} L/s · Gió cấp ${fmt(res.finalSupplyState.dbC, 1)}°C / ${fmt(res.finalSupplyState.rhPct, 0)}% RH`,
      metrics: {
        systemMode: res.systemMode,
        totalLoadKw: res.totalLoadKw,
        totalCondensateKgH: res.totalCondensateKgH,
        totalHumidifyKgH: res.totalHumidifyKgH,
        supplyDbC: res.finalSupplyState.dbC,
      },
    });
  } else if (action === 'pull-pressure-to-elec') {
    const res = calculatePressureDrop(state.pressure);
    state.fanElec.mode = 'airflow';
    state.fanElec.airflowLs = Math.round(state.pressure.airflowM3h * FACTORS.M3H_TO_LS);
    state.fanElec.pressurePa = Math.round(res.designTotalPa);
    state.fanElec.name = `Quạt — ${state.pressure.runName || 'Nhánh chính'}`;
    saveState(state);
    renderApp();
    showToast(`Đã lấy ${state.fanElec.airflowLs} L/s @ ${state.fanElec.pressurePa} Pa từ tab Tổn thất`);
  } else if (action === 'save-vent') {
    const res = calculateVentilation(state.vent);
    addEntry({
      type: 'vent',
      name: state.vent.roomName || 'Khu vực thông gió',
      summary: `${fmt(res.designFlowM3h, 0)} m³/h (${fmt(res.designFlowLs, 1)} L/s) · ACH ${fmt(res.effectiveAch, 1)}`,
      detail: `${res.diffuser.qty} × ${res.diffuser.preset.label} (cổ ${res.diffuser.neckSideMm}×${res.diffuser.neckSideMm} mm)`,
      metrics: {
        designFlowM3h: res.designFlowM3h,
        designFlowLs: res.designFlowLs,
        effectiveAch: res.effectiveAch,
        diffuserQty: res.diffuser.qty,
        neckSideMm: res.diffuser.neckSideMm,
      },
    });
  } else if (action === 'export-csv') {
    exportCsv();
  } else if (action === 'print-report') {
    window.print();
  } else if (action === 'copy-json') {
    copyJson();
  } else if (action === 'clear-entries') {
    if (confirm('Xóa toàn bộ hạng mục đã lưu trong hồ sơ?')) {
      state.entries = [];
      saveState(state);
      renderApp();
      showToast('Đã xóa sạch hồ sơ');
    }
  }
});

// Live binding for inputs & sliders without losing focus
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'hub-search-input') {
    const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
    const q = normalize(el.value);
    document.querySelectorAll('[data-hub-group]').forEach((section) => {
      let visibleCount = 0;
      section.querySelectorAll('[data-hub-item]').forEach((tile) => {
        const hay = normalize(tile.dataset.hubItem || '');
        const match = !q || hay.includes(q);
        tile.style.display = match ? '' : 'none';
        if (match) visibleCount++;
      });
      section.style.display = visibleCount > 0 ? '' : 'none';
    });
    return;
  }

  const path = el.dataset.bind;
  if (!path) return;
  if (el.tagName === 'SELECT') return; // Handled on change

  let val;
  if (el.type === 'number' || el.type === 'range') {
    val = el.dataset.unit ? convertInputToSI(el.dataset.unit, el.value) : Number(el.value);
    if (!Number.isFinite(val)) return;
  } else {
    val = el.value;
  }

  setNested(state, path, val);

  if (path.startsWith('chiller.') && path !== 'chiller.name' && path !== 'chiller.lengthM' && path !== 'chiller.fittingAllowancePct' && path !== 'chiller.pumpEff') {
    state.chiller.pickedDn = null;
  }

  // Auto-pick Daikin VRV model when user drags capacity slider/input
  if (path === 'vrv.targetKw') {
    const picked = pickModelByCapacity(state.vrv.seriesId, val);
    state.vrv.modelId = picked.id;
    state.vrv.branchCount = picked.flexBranches;
    document.querySelectorAll('[data-bind="vrv.branchCount"]').forEach((inp) => {
      inp.value = String(picked.flexBranches);
    });
    document.querySelectorAll('[data-bind="vrv.targetKw"]').forEach((peer) => {
      if (peer !== el) peer.value = String(val);
    });
  }

  saveState(state);

  // Sync paired slider <-> number input on duct airflow
  if (path === 'duct.airflowM3h') {
    const numStr = state.unitSystem === 'IP'
      ? String(Math.round(val * FACTORS.M3H_TO_CFM))
      : String(Math.round(val * FACTORS.M3H_TO_LS));
    document.querySelectorAll('[data-bind="duct.airflowM3h"]').forEach((peer) => {
      if (peer !== el) peer.value = numStr;
    });
  }

  // Sync paired slider <-> number inputs on Air Properties tab
  if (path === 'air.dbC' || path === 'air.wbC' || path === 'air.dpC') {
    const numStr = state.unitSystem === 'IP' ? String(+cToF(val).toFixed(1)) : String(+val.toFixed(1));
    document.querySelectorAll(`[data-bind="${path}"]`).forEach((peer) => {
      if (peer !== el) peer.value = numStr;
    });
  } else if (path === 'air.rh') {
    document.querySelectorAll('[data-bind="air.rh"]').forEach((peer) => {
      if (peer !== el) peer.value = String(val);
    });
  }

  updateLiveResultsOnly();
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.bindCheck) {
    setNested(state, el.dataset.bindCheck, Boolean(el.checked));
    saveState(state);
    updateLiveResultsOnly();
    return;
  }

  const path = el.dataset.bind;
  if (!path || el.tagName !== 'SELECT') return;

  setNested(state, path, el.value);

  if (el.dataset.actionChange === 'feMotorKw') {
    const kw = Number(el.value);
    state.fanElec.motorKw = kw;
    state.fanElec.motorEff = defaultMotorEfficiency(kw);
    state.fanElec.starterId = recommendStarter(kw, state.fanElec.phases);
    saveState(state);
    renderApp();
    return;
  }

  if (el.dataset.actionChange === 'fePhases') {
    const ph = Number(el.value);
    state.fanElec.phases = ph;
    if (ph === 1 && state.fanElec.starterId === 'sd') {
      state.fanElec.starterId = 'dol';
    }
    saveState(state);
    renderApp();
    return;
  }

  if (el.dataset.actionChange === 'chMaterial') {
    state.chiller.pickedDn = null;
    saveState(state);
    renderApp();
    return;
  }

  if (el.dataset.actionChange === 'outletType') {
    const def = OUTLET_TYPES.find((o) => o.id === el.value);
    if (def) state.outlet.targetVelMs = def.recVelMs;
    saveState(state);
    renderApp();
    return;
  }

  if (el.dataset.actionChange === 'climate') {
    const z = CLIMATE_ZONES_VN[el.value];
    if (z) {
      state.cooling.outdoorDB = z.outdoorDB;
      state.cooling.outdoorRH = z.outdoorRH;
    }
    saveState(state);
    renderApp();
    return;
  }

  if (el.dataset.actionChange === 'ductSystem') {
    const t = DUCT_SYSTEM_TARGETS[el.value];
    if (t) {
      state.duct.targetFrictionPaM = t.frictionPaM;
      state.duct.targetVelocityMs = t.maxVelMs * 0.85;
    }
    saveState(state);
    renderApp();
    return;
  }

  if (el.dataset.actionChange === 'ventSpace') {
    const s = VENTILATION_SPACES.find((x) => x.id === el.value);
    if (s) {
      state.vent.ach = s.achRec;
    }
    saveState(state);
    renderApp();
    return;
  }

  if (el.dataset.actionChange === 'rerender') {
    saveState(state);
    renderApp();
    return;
  }

  saveState(state);
  updateLiveResultsOnly();
});

// Initial render
renderApp();

// Register offline Service Worker in production web builds (skip inside Capacitor native shell)
const isNativeApp = Boolean(window.Capacitor?.isNativePlatform?.());
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNativeApp) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
