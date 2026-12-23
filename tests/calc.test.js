import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateCoolingLoad, humidityRatio } from '../src/calc/coolingLoad.js';
import {
  calcRectDuctMetrics,
  calcRoundDuctMetrics,
  colebrookFrictionFactor,
  equivalentDiameterMm,
  sizeDuct,
} from '../src/calc/ductSizing.js';
import { calculatePressureDrop } from '../src/calc/pressureDrop.js';
import { FACTORS, cToF, fToC } from '../src/calc/units.js';
import { calculateAffinityLaws, calculateVentilation } from '../src/calc/ventilation.js';
import { calculateAirProperties } from '../src/calc/psychrometrics.js';
import { calculateVrvSelection, pickModelByCapacity } from '../src/calc/daikinVrv.js';
import { calculateFanElectrical, recommendStarter } from '../src/calc/fanElectrical.js';
import { flowLsFromCoolingKw, sizeChillerPipe } from '../src/calc/chillerPipe.js';
import { convertCategoryValue } from '../src/calc/converter.js';
import { calculatePumpSizing } from '../src/calc/chillerPump.js';
import { calculateAirOutlet } from '../src/calc/airOutlet.js';
import { calculateAhuPau } from '../src/calc/ahuPau.js';

test('Unit conversions SI <-> Imperial are accurate', () => {
  assert.ok(Math.abs(1 * FACTORS.KW_TO_RT - 0.284345) < 1e-4);
  assert.ok(Math.abs(1000 * FACTORS.M3H_TO_CFM - 588.578) < 0.05);
  assert.ok(Math.abs(1 * FACTORS.PA_M_TO_INWG_100FT - 0.122366) < 1e-4);
  assert.ok(Math.abs(fToC(cToF(24)) - 24) < 1e-9);
});

test('Psychrometric humidity ratio matches ASHRAE sea-level tables', () => {
  // 24°C, 50% RH -> ~0.0093 kg/kg
  const wIn = humidityRatio(24, 50);
  assert.ok(wIn > 0.0090 && wIn < 0.0096, `Expected ~0.0093, got ${wIn}`);
  // 35°C, 65% RH -> ~0.0235 kg/kg
  const wOut = humidityRatio(35, 65);
  assert.ok(wOut > 0.0225 && wOut < 0.0245, `Expected ~0.0235, got ${wOut}`);
});

test('Cooling load for typical 45m2 HCMC office is physically realistic', () => {
  const res = calculateCoolingLoad({
    spaceType: 'office',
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
    safetyFactorPct: 10,
  });
  // Typical tropical Vietnam office load ~ 140-260 W/m2
  assert.ok(res.loadIntensityWm2 > 120 && res.loadIntensityWm2 < 280, `Unexpected intensity: ${res.loadIntensityWm2}`);
  assert.ok(res.shr > 0.60 && res.shr < 0.90, `Unexpected SHR: ${res.shr}`);
  assert.ok(res.supplyAirM3h > 800 && res.supplyAirM3h < 3500);
  assert.ok(res.freshAirM3h > 150);
});

test('Huebscher equivalent diameter & Colebrook-White match ASHRAE Ch.21', () => {
  // 400 x 250 mm rect -> De = 1.3 * (400*250)^0.625 / (650)^0.25 = 343.33 mm
  const de = equivalentDiameterMm(400, 250);
  assert.ok(Math.abs(de - 343.33) < 0.1, `Expected ~343.33 mm, got ${de}`);

  // Smooth/galvanized turbulent Re=1e5, eps/D=0.0002 -> f ≈ 0.0190
  const f = colebrookFrictionFactor(1e5, 0.0002);
  assert.ok(f > 0.0182 && f < 0.0198, `Expected ~0.0190, got ${f}`);
});

test('Duct sizer matches target friction rate ~1.0 Pa/m and computes 1180mm sections', () => {
  const res = sizeDuct({
    airflowM3h: 1800,
    method: 'friction',
    shape: 'round',
    systemType: 'mainSupply',
    materialId: 'galvanized',
    targetFrictionPaM: 1.0,
    ductLengthM: 18,
  });
  assert.ok(res.round.diameterMm >= 300 && res.round.diameterMm <= 400, `Got Ø${res.round.diameterMm}`);
  assert.ok(res.round.frictionPaPerM <= 1.25 && res.round.frictionPaPerM >= 0.45);
  assert.equal(res.sectionCount1180, Math.ceil(18000 / 1180));

  const mRect = calcRectDuctMetrics(1800, 450, 300, 0.09);
  const mRound = calcRoundDuctMetrics(1800, mRect.equivalentDiameterMm, 0.09);
  assert.ok(mRect.velocityMs > 2 && mRect.velocityMs < 8);
  assert.ok(Math.abs(mRect.frictionPaPerM - mRound.frictionPaPerM) < 0.35);
});

test('Static pressure drop & fan power scale properly', () => {
  const res = calculatePressureDrop({
    airflowM3h: 1800,
    shape: 'rect',
    widthMm: 450,
    heightMm: 300,
    lengthM: 28,
    fanEfficiency: 0.65,
    motorEfficiency: 0.88,
    safetyPct: 15,
    items: [
      { id: '1', fittingId: 'elbow90_rect_vaned', qty: 3 },
      { id: '2', fittingId: 'diffuser', qty: 1 },
      { id: '3', fittingId: 'filter_g4', qty: 1 },
    ],
  });
  assert.ok(res.straightPa > 10 && res.straightPa < 60);
  assert.ok(res.componentPa === 110); // 25 + 85
  assert.ok(Math.abs(res.designTotalPa - res.rawTotalPa * 1.15) < 1e-6);
  assert.ok(res.motorInputKw > 0.05 && res.motorInputKw < 1.5);
});

test('Ventilation ACH & Fan Affinity Laws follow exact cubic rule', () => {
  const v = calculateVentilation({
    spaceId: 'meeting',
    area: 36,
    height: 3.0,
    people: 14,
    ach: 10,
    diffuserId: 'sag_ceil',
    diffuserQty: 4,
  });
  // Volume 108 m3 * 10 ACH = 1080 m3/h vs (14*8.5 + 36*0.3)*3.6 = 467.3 m3/h
  assert.ok(Math.abs(v.flowByAchM3h - 1080) < 1e-6);
  assert.equal(v.designFlowM3h, 1080);
  assert.ok(v.diffuser.neckSideMm >= 150);

  const fan = calculateAffinityLaws({ q1: 2000, p1: 250, kw1: 1.0, n1: 1000, n2: 500 });
  assert.ok(Math.abs(fan.q2 - 1000) < 1e-6);
  assert.ok(Math.abs(fan.p2 - 62.5) < 1e-6);
  assert.ok(Math.abs(fan.kw2 - 0.125) < 1e-6);
});

test('Psychrometric air properties match ASHRAE standard sea-level values and round-trip across modes', () => {
  // 24°C DB, 55% RH at 101.325 kPa -> W ~ 10.3 g/kg, h ~ 50.2 kJ/kg, DP ~ 14.4°C, WB ~ 17.5°C
  const byRh = calculateAirProperties({ mode: 'rh', dbC: 24, rh: 55, pressureKpa: 101.325 });
  assert.ok(byRh.wGKg > 10.0 && byRh.wGKg < 10.7, `Unexpected W: ${byRh.wGKg}`);
  assert.ok(byRh.enthalpyKjKg > 49.0 && byRh.enthalpyKjKg < 51.5, `Unexpected h: ${byRh.enthalpyKjKg}`);
  assert.ok(byRh.dpC > 13.8 && byRh.dpC < 15.0, `Unexpected DP: ${byRh.dpC}`);
  assert.ok(byRh.wbC > 16.8 && byRh.wbC < 18.2, `Unexpected WB: ${byRh.wbC}`);
  assert.ok(byRh.densityKgM3 > 1.16 && byRh.densityKgM3 < 1.21, `Unexpected density: ${byRh.densityKgM3}`);

  // Round-trip via DB + WB
  const byWb = calculateAirProperties({ mode: 'wb', dbC: 24, wbC: byRh.wbC, pressureKpa: 101.325 });
  assert.ok(Math.abs(byWb.rhPct - 55) < 0.8, `Expected RH ~55%, got ${byWb.rhPct}`);

  // Round-trip via DB + DP
  const byDp = calculateAirProperties({ mode: 'dp', dbC: 24, dpC: byRh.dpC, pressureKpa: 101.325 });
  assert.ok(Math.abs(byDp.rhPct - 55) < 0.5, `Expected RH ~55%, got ${byDp.rhPct}`);
});

test('Daikin VRV FCU selector picks right model and sizes flex duct & diffuser', () => {
  const m = pickModelByCapacity('FXSQ', 7.5);
  assert.equal(m.model, 'FXSQ80PAVE');

  const res = calculateVrvSelection({
    seriesId: 'FXSQ',
    modelId: 'FXSQ80PAVE',
    fanSpeed: 'hi',
    branchCount: 3,
    flexLenM: 2.5,
    diffuserType: 'sag',
  });
  // 23.0 m³/min = 383.3 L/s = 1380 m³/h
  assert.ok(Math.abs(res.airflowLs - 383.33) < 0.5, `Got ${res.airflowLs} L/s`);
  assert.ok(Math.abs(res.airflowM3h - 1380) < 1e-6);
  assert.ok(res.flexDiaMm >= 150 && res.flexDiaMm <= 250, `Got Ø${res.flexDiaMm}`);
  assert.ok(res.flexVelMs > 1.5 && res.flexVelMs < 4.5, `Got v=${res.flexVelMs}`);
  assert.equal(res.totalFlexM, 7.5);
  assert.ok(res.diffuser.sizeText.includes('mm'));
});

test('Fan electrical power, cable sizing, voltage drop, and starter recommendations', () => {
  // 7.5 kW, 3-phase 380V, Y-Δ, 35m Cu cable
  assert.equal(recommendStarter(3.0, 3), 'dol');
  assert.equal(recommendStarter(11, 3), 'sd');
  assert.equal(recommendStarter(37, 3), 'soft');
  assert.equal(recommendStarter(75, 3), 'vfd');

  const res = calculateFanElectrical({
    mode: 'motor',
    motorKw: 7.5,
    phases: 3,
    starterId: 'sd',
    cosPhi: 0.85,
    motorEff: 0.88,
    lengthM: 35,
    conductor: 'cu',
    maxDropPct: 3,
  });
  // I = 7500 / (sqrt(3)*380*0.85*0.88) ≈ 15.23 A
  assert.ok(res.ratedCurrentA > 14.5 && res.ratedCurrentA < 16.0, `Got ${res.ratedCurrentA} A`);
  assert.ok(res.breakerA >= 20 && res.breakerA <= 32, `Got CB ${res.breakerA} A`);
  assert.ok(res.cableSpec.includes('2×(3×'), `Expected Y-Δ 6-wire spec, got ${res.cableSpec}`);
  assert.ok(res.voltageDropPct < 3.0, `Drop too high: ${res.voltageDropPct}%`);

  // Fire-rated mode from airflow L/s & Pa
  const smoke = calculateFanElectrical({
    mode: 'airflow',
    airflowLs: 5000,
    pressurePa: 600,
    fanEff: 0.65,
    phases: 3,
    isFireRated: true,
    lengthM: 60,
  });
  assert.ok(smoke.motorKw >= 5.5 && smoke.motorKw <= 11);
  assert.ok(smoke.cableSpec.includes('FR-Cu/Mica'));
});

test('Chiller pipe sizing computes water flow L/s, SCH40 DN, velocity, and friction drop', () => {
  // 100 RT (~351.7 kW) at ΔT=5°C -> ~16.79 L/s (~266 GPM)
  const qLs = flowLsFromCoolingKw(351.685, 5);
  assert.ok(Math.abs(qLs - 16.78) < 0.15, `Got ${qLs} L/s`);

  const res = sizeChillerPipe({
    mode: 'kw',
    coolingKw: 35,
    deltaTC: 5,
    materialId: 'steel_sch40',
    method: 'friction',
    maxFrictionPaM: 250,
    lengthM: 30,
    fittingAllowancePct: 35,
  });
  assert.ok(res.flowLs > 1.6 && res.flowLs < 1.75);
  assert.ok(res.active.velocityMs > 0.5 && res.active.velocityMs < 2.0);
  assert.ok(res.active.frictionPaPerM <= 250);
  assert.ok(res.totalHeadM > 0.5 && res.totalHeadM < 3.0);
});

test('Unit converter handles airflow, cooling power, pressure, and affine temperature', () => {
  const air = convertCategoryValue('airflow', 500, 'ls').results;
  const m3h = air.find((x) => x.id === 'm3h').value;
  const cfm = air.find((x) => x.id === 'cfm').value;
  assert.ok(Math.abs(m3h - 1800) < 0.1);
  assert.ok(Math.abs(cfm - 1059.44) < 0.5);

  const pwr = convertCategoryValue('power', 1, 'rt').results;
  assert.ok(Math.abs(pwr.find((x) => x.id === 'kw').value - 3.51685) < 1e-3);
  assert.ok(Math.abs(pwr.find((x) => x.id === 'btuh').value - 12000) < 1);

  const tmp = convertCategoryValue('temp', 25, 'c').results;
  assert.ok(Math.abs(tmp.find((x) => x.id === 'f').value - 77) < 1e-6);
  assert.ok(Math.abs(tmp.find((x) => x.id === 'k').value - 298.15) < 1e-6);
});

test('Chiller pump sizing computes TDH, hydraulic/shaft power, IEC motor, and NPSHa', () => {
  const closed = calculatePumpSizing({
    mode: 'flow',
    flowLs: 16.8,
    systemType: 'closed',
    pipeDropM: 10,
    evapDropM: 5.5,
    coilDropM: 4.5,
    valveDropM: 4,
    miscDropM: 2.5,
    safetyPct: 10,
    pumpEff: 0.72,
  });
  // raw = 26.5 m -> design = 29.15 mH2O
  assert.ok(Math.abs(closed.totalHeadM - 29.15) < 0.05, `Got ${closed.totalHeadM}`);
  assert.ok(closed.shaftKw > 6 && closed.shaftKw < 8, `Got ${closed.shaftKw} kW`);
  assert.ok(closed.suggestedMotorKw >= closed.shaftKw);

  const open = calculatePumpSizing({
    mode: 'flow',
    flowLs: 20,
    systemType: 'open',
    staticHeadM: 4.5,
    suctionLiftM: 1.5,
  });
  assert.ok(open.npshAvailableM > 6 && open.npshAvailableM < 9, `Got NPSHa=${open.npshAvailableM}`);
});

test('Air outlet selection computes neck sizes, throw, pressure drop, and NC noise', () => {
  const sag = calculateAirOutlet({
    typeId: 'sag',
    totalFlowLs: 360,
    qty: 4,
    roomId: 'office',
    targetVelMs: 2.5,
  });
  assert.equal(sag.flowLs, 90);
  assert.ok(sag.sizeText.includes('×'));
  assert.ok(sag.pressureDropPa > 2 && sag.pressureDropPa < 30);
  assert.ok(sag.throwM > 1.0 && sag.throwM < 10.0);
  assert.ok(sag.ncEstimate >= 15 && sag.ncEstimate <= 45);

  const slot = calculateAirOutlet({
    typeId: 'slot',
    totalFlowLs: 200,
    qty: 2,
    roomId: 'bedroom',
    targetVelMs: 3.0,
    slotCount: 2,
  });
  assert.ok(slot.sizeText.includes('2 khe'));
});

test('AHU / PAU psychrometric cycles compute cooling, condensate, mixing, and winter heating/humidification', () => {
  // Summer AHU mixing (OA 34°C/60%, RA 25°C/50%, 8400/33000 m³/h)
  const ahu = calculateAhuPau({
    systemMode: 'ahu',
    season: 'cooling',
    oaDbC: 34, oaRh: 60,
    raDbC: 25, raRh: 50,
    freshFlowM3h: 8400, supplyFlowM3h: 33000,
    roomSensibleKw: 110.5, roomLatentKw: 3.5,
  });
  assert.ok(ahu.totalLoadKw > 180 && ahu.totalLoadKw < 250, `Got ${ahu.totalLoadKw} kW`);
  assert.ok(ahu.totalCondensateKgH > 50 && ahu.totalCondensateKgH < 160, `Got ${ahu.totalCondensateKgH} kg/h`);
  assert.equal(ahu.states.length, 4); // OA, RA, MA, SA

  // Summer PAU -> AHU cascade
  const pauAhu = calculateAhuPau({
    systemMode: 'pau_ahu',
    season: 'cooling',
    oaDbC: 35, oaRh: 65,
    raDbC: 23, raRh: 50,
    freshFlowM3h: 10000, supplyFlowM3h: 30000,
    roomSensibleKw: 90.4, roomLatentKw: 0,
    pauTargetDbC: 14, pauTargetMode: 'rh90',
  });
  assert.equal(pauAhu.equipment.length, 2);
  assert.ok(pauAhu.totalLoadKw > 200 && pauAhu.totalLoadKw < 320, `Got ${pauAhu.totalLoadKw} kW`);

  // Winter heating & humidification
  const winter = calculateAhuPau({
    systemMode: 'pau_ahu',
    season: 'heating',
    oaDbC: 10, oaRh: 80,
    raDbC: 23, raRh: 50,
    freshFlowM3h: 10000, supplyFlowM3h: 30000,
    roomSensibleKw: 20.2, roomLatentKw: 0,
    pauTargetDbC: 14, pauTargetMode: 'roomW',
  });
  assert.ok(winter.totalLoadKw > 40 && winter.totalLoadKw < 90, `Got heat ${winter.totalLoadKw} kW`);
  assert.ok(winter.totalHumidifyKgH > 15 && winter.totalHumidifyKgH < 50, `Got hum ${winter.totalHumidifyKgH} kg/h`);
  assert.equal(winter.states.length, 6); // OA, H, OSA, RA, MA, SA
});
