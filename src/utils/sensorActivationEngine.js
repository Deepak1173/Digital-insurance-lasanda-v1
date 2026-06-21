// Determines which sensors detect an emergency and when they activate.
// Each sensor type maps to the emergency types it can detect.

import { calculateAllSensorResponses } from './sensorResponseEngine.js';

// Explicit first-version scale assumption. Calibration can override this via scaleFactor.
export const MODEL_UNIT_TO_METRES = 1;

const HAZARD_INTENSITY = {
  fire:      100,
  explosion: 100,
  flood:     100,
  gasLeak:   60,
  riot:      100,
};

function scalePosition(position, scaleFactor) {
  if (!position) return null;
  const sf = scaleFactor || 1;
  return {
    x: (Number(position.x) || 0) * sf,
    y: (Number(position.y) || 0) * sf,
    z: (Number(position.z) || 0) * sf,
  };
}

/**
 * Compute activation status for every sensor at a given simulation time.
 *
 * @param {object[]} sensors        - sensor array from App state
 * @param {{x,y,z}} incidentPoint   - incident origin in model units
 * @param {string}  emergencyType   - 'fire' | 'explosion' | 'flood' | 'gasLeak' | 'riot'
 * @param {number}  timeSeconds     - elapsed simulation time
 * @param {number}  scaleFactor     - metres per model unit
 * @returns {object[]} activation records, one per sensor
 */
export function computeSensorActivations(sensors, incidentPoint, emergencyType, timeSeconds, scaleFactor = 1) {
  if (!incidentPoint) return [];

  const sf = scaleFactor || MODEL_UNIT_TO_METRES;
  const scaledSensors = sensors.map((sensor) => ({
    ...sensor,
    position: scalePosition(sensor.position, sf),
  }));
  const hazard = {
    type: emergencyType,
    position: scalePosition(incidentPoint, sf),
    intensity: HAZARD_INTENSITY[emergencyType] ?? 100,
    startTime: 0,
  };

  return calculateAllSensorResponses(scaledSensors, hazard, timeSeconds).map((response) => {
    const original = sensors.find((sensor) => sensor.id === response.sensorId);
    return {
      ...response,
      sensorName: original?.name || response.sensorName,
      legacyStatus: ['Warning', 'Critical'].includes(response.status) ? 'Activated' : response.status,
    };
  });
}

/** Return only activated sensor records */
export function getActivatedSensors(activations) {
  return activations.filter((a) => ['Warning', 'Critical'].includes(a.status));
}

/** Return earliest activation time across all activated sensors, or null if none */
export function getFirstDetectionTime(activations) {
  const active = getActivatedSensors(activations).filter((a) => a.activationTime !== null);
  if (active.length === 0) return null;
  return Math.min(...active.map((a) => a.activationTime));
}
