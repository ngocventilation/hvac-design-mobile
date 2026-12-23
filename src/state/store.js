import { DEFAULT_PRESSURE_ITEMS } from '../calc/pressureDrop.js';

const STORAGE_KEY = 'airspec_hvac_state_v1';

export function createDefaultState() {
  return {
    tab: 'home', // 'home' | 'cooling' | 'duct' | 'pressure' | 'vent' | 'air' | 'vrv' | 'fanElec' | 'chiller' | 'converter' | 'projects'
    unitSystem: 'SI', // 'SI' | 'IP'
    theme: 'light', // 'light' | 'dark'
    cooling: {
      roomName: 'Phòng làm việc Tầng 3',
      spaceType: 'office',
      climateZone: 'south',
      area: 45,
      height: 3.0,
      occupants: 5,
      outdoorDB: 35,
      outdoorRH: 65,
      indoorDB: 24,
      indoorRH: 55,
      exposedWallArea: 18,
      glassArea: 8,
      orientation: 'E',
      shading: 'blind',
      roofType: 'internalFloor',
      lightingWm2: 12,
      equipmentWm2: 15,
      deltaTSupplyC: 10,
      safetyFactorPct: 10,
    },
    duct: {
      runName: 'Ống gió cấp chính SA-01',
      airflowM3h: 1800,
      method: 'friction', // 'friction' | 'velocity'
      shape: 'rect', // 'rect' | 'round'
      systemType: 'mainSupply',
      materialId: 'galvanized',
      targetFrictionPaM: 1.0,
      targetVelocityMs: 6.5,
      maxHeightMm: 0,
      ductLengthM: 18,
    },
    pressure: {
      runName: 'Nhánh bất lợi nhất (Index Run)',
      airflowM3h: 1800,
      shape: 'rect',
      widthMm: 450,
      heightMm: 300,
      diameterMm: 400,
      lengthM: 28,
      roughnessMm: 0.09,
      fanEfficiency: 0.65,
      motorEfficiency: 0.88,
      safetyPct: 15,
      items: structuredClone(DEFAULT_PRESSURE_ITEMS),
      addFittingId: 'elbow90_rect_vaned',
    },
    vent: {
      roomName: 'Phòng họp lớn',
      spaceId: 'meeting',
      area: 36,
      height: 3.0,
      people: 14,
      ach: 10,
      diffuserId: 'sag_ceil',
      diffuserQty: 4,
      // Fan affinity law calculator
      fanQ1: 2000,
      fanP1: 250,
      fanKw1: 0.75,
      fanN1: 1450,
      fanN2: 1160,
    },
    air: {
      label: 'Văn phòng trong nhà',
      mode: 'rh', // 'rh' | 'wb' | 'dp'
      dbC: 24,
      rh: 55,
      wbC: 17.5,
      dpC: 14.4,
      pressureKpa: 101.325,
    },
    vrv: {
      tag: 'FCU-01 Phòng làm việc',
      seriesId: 'FXSQ',
      modelId: 'FXSQ80PAVE',
      targetKw: 7.5,
      fanSpeed: 'hi',
      branchCount: 3,
      flexLenM: 2.5,
      maxFlexVelMs: 3.8,
      diffuserType: 'sag',
    },
    fanElec: {
      name: 'Quạt cấp khí tươi FAF-01',
      mode: 'motor', // 'motor' | 'airflow'
      motorKw: 7.5,
      airflowLs: 1500,
      pressurePa: 450,
      fanEff: 0.65,
      phases: 3,
      starterId: 'sd',
      cosPhi: 0.85,
      motorEff: 0.88,
      lengthM: 35,
      conductor: 'cu',
      maxDropPct: 3,
      isFireRated: false,
    },
    chiller: {
      name: 'Ống cấp nước lạnh CHWS-01',
      mode: 'kw', // 'kw' | 'flow'
      coolingKw: 35,
      flowLs: 1.67,
      deltaTC: 5,
      materialId: 'steel_sch40',
      method: 'friction', // 'friction' | 'velocity'
      maxFrictionPaM: 250,
      maxVelocityMs: 1.5,
      lengthM: 30,
      fittingAllowancePct: 35,
      pumpEff: 0.70,
      pickedDn: null,
    },
    converter: {
      categoryId: 'airflow',
      value: 500,
      fromUnit: 'ls',
    },
    pump: {
      name: 'Bơm nước lạnh CHWP-01',
      mode: 'flow', // 'flow' | 'kw'
      flowLs: 16.8,
      coolingKw: 350,
      deltaTC: 5,
      systemType: 'closed',
      pipeDropM: 10.0,
      evapDropM: 5.5,
      coilDropM: 4.5,
      valveDropM: 4.0,
      miscDropM: 2.5,
      staticHeadM: 0,
      safetyPct: 10,
      pumpEff: 0.72,
      motorEff: 0.90,
      suctionLiftM: 1.5,
    },
    outlet: {
      name: 'Miệng gió cấp SAG — VP tầng 3',
      typeId: 'sag',
      totalFlowLs: 360,
      qty: 4,
      roomId: 'office',
      targetVelMs: 2.5,
      slotCount: 0,
    },
    ahuPau: {
      subTab: 'point', // 'point' | 'ahu'
      name: 'PAU → AHU Tầng 3',
      systemMode: 'pau_ahu', // 'ahu' | 'pau' | 'pau_ahu'
      season: 'cooling', // 'cooling' | 'heating'
      oaDbC: 35,
      oaRh: 65,
      raDbC: 23,
      raRh: 50,
      freshFlowM3h: 10000,
      supplyFlowM3h: 30000,
      roomSensibleKw: 90.4,
      roomLatentKw: 0,
      pauTargetDbC: 14,
      pauTargetMode: 'rh90',
      waterDeltaTC: 5,
      pressureKpa: 101.325,
    },
    projectName: 'Dự án Văn phòng ABC',
    entries: [],
  };
}

export function loadState() {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const saved = JSON.parse(raw);
    return {
      ...def,
      ...saved,
      cooling: { ...def.cooling, ...(saved.cooling || {}) },
      duct: { ...def.duct, ...(saved.duct || {}) },
      pressure: { ...def.pressure, ...(saved.pressure || {}), items: saved.pressure?.items ?? def.pressure.items },
      vent: { ...def.vent, ...(saved.vent || {}) },
      air: { ...def.air, ...(saved.air || {}) },
      vrv: { ...def.vrv, ...(saved.vrv || {}) },
      fanElec: { ...def.fanElec, ...(saved.fanElec || {}) },
      chiller: { ...def.chiller, ...(saved.chiller || {}) },
      converter: { ...def.converter, ...(saved.converter || {}) },
      pump: { ...def.pump, ...(saved.pump || {}) },
      outlet: { ...def.outlet, ...(saved.outlet || {}) },
      ahuPau: { ...def.ahuPau, ...(saved.ahuPau || {}) },
      entries: Array.isArray(saved.entries) ? saved.entries : [],
    };
  } catch {
    return def;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing
  }
}
