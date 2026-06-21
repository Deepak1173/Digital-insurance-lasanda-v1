// Emergency simulation orchestrator.
// Delegates frame computation to type-specific modules and assembles the result object.
// All outputs are indicative and for preliminary planning only.

import { computeFireFrames, generateFireRecommendations }           from './fireSimulation.js';
import { computeExplosionFrames, generateExplosionRecommendations } from './explosionSimulation.js';
import { computeRiotFrames, generateRiotRecommendations }           from './riotSimulation.js';
import { computeFloodFrames, generateFloodRecommendations }         from './floodSimulation.js';
import { computeGasLeakFrames, generateGasLeakRecommendations }     from './gasLeakSimulation.js';
import { getActivatedSensors, getFirstDetectionTime }               from './sensorActivationEngine.js';
import { generateOccupancyRecommendations }                         from './occupancyEngine.js';
import { calculateCoverageSummary }                                 from './coverageEngine.js';

let scenarioCounter = 1;
function generateScenarioId() {
  return `SCN${String(scenarioCounter++).padStart(3, '0')}`;
}

const TYPE_LABELS = {
  fire:      'Fire',
  explosion: 'Explosion',
  riot:      'Riot / Unauthorised Entry',
  flood:     'Flood',
  gasLeak:   'Gas Leak',
};

/**
 * Run a full simulation and return a result object.
 *
 * @param {object} config        - { type, location, locationLabel, params }
 * @param {object[]} sensors     - sensor array from App state
 * @param {object} occupancy     - occupancy configuration
 * @param {object|null} modelInfo - model dimensions info
 * @param {number} scaleFactor   - metres per model unit
 */
export function runEmergencySimulation(config, sensors, occupancy, modelInfo, scaleFactor) {
  if (!config?.type || !config?.location) {
    throw new Error('Simulation config must include type and location.');
  }

  let frames, recommendations;

  switch (config.type) {
    case 'fire': {
      frames = computeFireFrames(config, sensors, occupancy, modelInfo, scaleFactor);
      recommendations = generateFireRecommendations(frames, config, sensors);
      break;
    }
    case 'explosion': {
      frames = computeExplosionFrames(config, sensors, occupancy, modelInfo, scaleFactor);
      recommendations = generateExplosionRecommendations(frames, config, sensors);
      break;
    }
    case 'riot': {
      frames = computeRiotFrames(config, sensors, occupancy, modelInfo, scaleFactor);
      recommendations = generateRiotRecommendations(frames, config, sensors);
      break;
    }
    case 'flood': {
      frames = computeFloodFrames(config, sensors, occupancy, modelInfo, scaleFactor);
      recommendations = generateFloodRecommendations(frames, config, sensors);
      break;
    }
    case 'gasLeak': {
      frames = computeGasLeakFrames(config, sensors, occupancy, modelInfo, scaleFactor);
      recommendations = generateGasLeakRecommendations(frames, config, sensors);
      break;
    }
    default:
      throw new Error(`Unknown emergency type: ${config.type}`);
  }

  if (!frames?.length) throw new Error('Simulation produced no frames.');

  const finalFrame  = frames[frames.length - 1];
  const allActivations  = finalFrame.sensorActivations ?? [];
  const activated       = getActivatedSensors(allActivations);
  const firstDetection  = getFirstDetectionTime(frames.flatMap((frame) => frame.sensorActivations ?? []));
  const finalOccupancy  = finalFrame.occupancyImpact ?? {};
  const blockedRoutes   = estimateBlockedRoutes(finalFrame);
  const availableExits  = estimateAvailableExits(finalFrame, sensors);
  const occupancySummary = normalizeOccupancySummary(finalOccupancy, occupancy, blockedRoutes, availableExits);
  const coverageIntelligence = calculateCoverageSummary(sensors, null, { modelInfo });

  const dataLimitations = buildDataLimitations(config, sensors, modelInfo);

  // Merge occupancy-level recommendations
  const occRecs = generateOccupancyRecommendations(finalOccupancy, occupancy)
    .map((text) => ({ priority: 'High', text }));
  const allRecs = [...occRecs, ...recommendations];

  const finalSummary = {
    riskLevel:       classifyOverallRisk(finalFrame),
    affectedPeople:  occupancySummary.affectedPeople,
    inCriticalZone:  occupancySummary.inCriticalZone,
    evacuatingPeople: occupancySummary.evacuatingPeople,
    trappedPeople:   occupancySummary.trappedPeople,
    requiresAssistance: occupancySummary.requiresAssistance,
    activatedSensors: activated.length,
    firstDetectionTime: firstDetection,
    blockedRoutes,
    availableExits,
    coverageIntelligence,
    recommendations: allRecs,
    dataLimitations,
    simulationConfidence: dataLimitations.length > 3 ? 'Low' : dataLimitations.length > 1 ? 'Medium' : 'High',
  };

  return {
    scenarioId:           generateScenarioId(),
    scenarioType:         config.type,
    scenarioLabel:        TYPE_LABELS[config.type] ?? config.type,
    incidentLocation:     config.location,
    incidentLocationLabel: config.locationLabel ?? 'Unknown location',
    params:               config.params,
    occupancy,
    durationSeconds:      config.params?.durationSeconds ?? 600,
    frames,
    finalSummary,
    createdAt:            new Date().toISOString(),
    disclaimer: 'This simulation is indicative only and does not replace professional engineering, fire safety, structural, or evacuation analysis.',
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeOccupancySummary(finalOccupancy, occupancy, blockedRoutes, availableExits) {
  const totalPeople = Math.max(0, Number(occupancy?.totalPeople) || 0);
  const affectedPeople = clamp(Number(finalOccupancy.totalAffected) || 0, 0, totalPeople);
  const inCriticalZone = clamp(Number(finalOccupancy.inCritical) || 0, 0, totalPeople);

  const knownRoutes = Math.max(availableExits + blockedRoutes, availableExits, blockedRoutes, 1);
  const blockedRouteFactor = clamp(blockedRoutes / knownRoutes, 0, 1);
  const congestionFactor = 0.65;
  const routeDelay = Math.round(affectedPeople * blockedRouteFactor * congestionFactor);
  const rawTrapped = Math.max(Number(finalOccupancy.trapped) || 0, routeDelay);
  const trappedPeople = clamp(rawTrapped, 0, affectedPeople);
  const evacuatingPeople = clamp(affectedPeople - trappedPeople, 0, affectedPeople);
  const requiresAssistance = clamp(Number(finalOccupancy.requiresAssistance) || 0, 0, Math.max(trappedPeople, affectedPeople));

  return {
    affectedPeople,
    inCriticalZone,
    trappedPeople,
    evacuatingPeople,
    requiresAssistance,
  };
}

function classifyOverallRisk(frame) {
  const zones = frame.impactZones ?? [];
  if (zones.some((z) => ['extreme', 'critical'].includes(z.level))) return 'High';
  if (zones.some((z) => z.level === 'serious')) return 'Medium';
  return 'Low';
}

function estimateBlockedRoutes(frame) {
  const maxCritR = (frame.impactZones ?? [])
    .filter((z) => ['extreme', 'critical'].includes(z.level))
    .reduce((max, z) => Math.max(max, z.radius), 0);

  if (maxCritR > 15) return 3;
  if (maxCritR > 7)  return 2;
  if (maxCritR > 2)  return 1;
  return 0;
}

function estimateAvailableExits(frame, sensors) {
  const accessSensors = sensors.filter((s) => s.type === 'Access Route Sensor');
  const activatedIds  = (frame.sensorActivations ?? [])
    .filter((a) => ['Warning', 'Critical'].includes(a.status)).map((a) => a.sensorId);

  const blocked = accessSensors.filter((s) => activatedIds.includes(s.id)).length;
  const total   = Math.max(accessSensors.length, 2); // assume minimum 2 exits if none marked
  return Math.max(0, total - blocked);
}

function buildDataLimitations(config, sensors, modelInfo) {
  const lims = [];
  if (!modelInfo) lims.push('Model dimensions not confirmed — spatial calculations are approximate.');
  if (sensors.length === 0) lims.push('No sensors placed — sensor activation analysis unavailable.');
  if (config.type === 'fire' && !sensors.some((s) => ['Fire Sensor','Heat Sensor','Smoke Sensor'].includes(s.type))) {
    lims.push('No fire detection sensors — first detection time cannot be calculated.');
  }
  lims.push('Room boundaries and door positions are not modelled — spread may differ in practice.');
  lims.push('Occupancy distribution is estimated — actual impact depends on real occupancy data.');
  lims.push('Model scale assumes 1 model unit = 1 metre unless calibrated.');
  lims.push('Coverage estimates use rule-based geometric assumptions. Room boundaries, walls, airflow, occlusion, and verified building plans are not yet modelled.');
  return lims;
}
