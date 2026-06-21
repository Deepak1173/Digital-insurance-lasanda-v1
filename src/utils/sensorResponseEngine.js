const SENSOR_RESPONSE_CONFIG = {
  'Heat Sensor': {
    hazardTypes: ['fire', 'heat', 'explosion'],
    unit: 'deg C',
    baseline: 22,
    defaultImpact: 90,
    decayRate: 8,
    defaultRange: 10,
    warningThreshold: 45,
    criticalThreshold: 58,
    metricLabel: 'temperature',
    spreadSpeed: 0.8,
    responseDelay: 3,
  },
  'Temperature Sensor': {
    hazardTypes: ['fire', 'heat', 'environmental'],
    unit: 'deg C',
    baseline: 22,
    defaultImpact: 70,
    decayRate: 10,
    defaultRange: 12,
    warningThreshold: 35,
    criticalThreshold: 50,
    metricLabel: 'temperature',
    spreadSpeed: 0.6,
    responseDelay: 4,
  },
  'Smoke Sensor': {
    hazardTypes: ['fire', 'smoke', 'gasLeak'],
    unit: '%',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 10,
    defaultRange: 12,
    warningThreshold: 30,
    criticalThreshold: 60,
    metricLabel: 'smoke density',
    spreadSpeed: 1.2,
    responseDelay: 2,
  },
  'Fire Sensor': {
    hazardTypes: ['fire'],
    unit: 'risk index',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 9,
    defaultRange: 12,
    warningThreshold: 35,
    criticalThreshold: 70,
    metricLabel: 'fire risk index',
    spreadSpeed: 1,
    responseDelay: 2,
  },
  'Gas Sensor': {
    hazardTypes: ['gasLeak', 'fire'],
    unit: '%LEL',
    baseline: 0,
    defaultImpact: 60,
    decayRate: 6,
    defaultRange: 8,
    warningThreshold: 10,
    criticalThreshold: 20,
    metricLabel: 'gas level',
    spreadSpeed: 0.9,
    responseDelay: 3,
  },
  'Air Quality Sensor': {
    hazardTypes: ['smoke', 'airQuality', 'fire', 'gasLeak'],
    unit: 'IAQ index',
    baseline: 25,
    defaultImpact: 100,
    decayRate: 12,
    defaultRange: 15,
    warningThreshold: 75,
    criticalThreshold: 120,
    metricLabel: 'IAQ value',
    spreadSpeed: 0.8,
    responseDelay: 4,
  },
  'Humidity Sensor': {
    hazardTypes: ['flood', 'waterLeak', 'environmental'],
    unit: '%RH',
    baseline: 45,
    defaultImpact: 45,
    decayRate: 8,
    defaultRange: 10,
    warningThreshold: 70,
    criticalThreshold: 85,
    metricLabel: 'humidity',
    spreadSpeed: 0.5,
    responseDelay: 5,
  },
  'Water Leak Sensor': {
    hazardTypes: ['waterLeak', 'flood'],
    unit: 'leak score',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 3,
    defaultRange: 5,
    warningThreshold: 25,
    criticalThreshold: 60,
    metricLabel: 'leak score',
    spreadSpeed: 0.4,
    responseDelay: 1,
  },
  'Flood Sensor': {
    hazardTypes: ['flood', 'waterLeak'],
    unit: 'water level index',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 5,
    defaultRange: 8,
    warningThreshold: 30,
    criticalThreshold: 70,
    metricLabel: 'flood level index',
    spreadSpeed: 0.5,
    responseDelay: 2,
  },
  'Security Sensor': {
    hazardTypes: ['intrusion', 'security', 'riot'],
    unit: 'security risk index',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 7,
    defaultRange: 10,
    warningThreshold: 35,
    criticalThreshold: 70,
    metricLabel: 'security risk',
    spreadSpeed: 999,
    responseDelay: 1,
  },
  'Access Route Sensor': {
    hazardTypes: ['blockedRoute', 'fire', 'crowd', 'riot', 'flood', 'explosion'],
    unit: 'route risk index',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 8,
    defaultRange: 12,
    warningThreshold: 30,
    criticalThreshold: 65,
    metricLabel: 'route risk',
    spreadSpeed: 1,
    responseDelay: 2,
  },
  'Power Failure Sensor': {
    hazardTypes: ['powerFailure', 'fire', 'explosion'],
    unit: 'outage risk index',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 6,
    defaultRange: 10,
    warningThreshold: 30,
    criticalThreshold: 70,
    metricLabel: 'outage risk',
    spreadSpeed: 999,
    responseDelay: 1,
  },
  'Structural Sensor': {
    hazardTypes: ['structural', 'impact', 'fire', 'explosion'],
    unit: 'structural stress index',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 7,
    defaultRange: 10,
    warningThreshold: 35,
    criticalThreshold: 75,
    metricLabel: 'structural stress',
    spreadSpeed: 2,
    responseDelay: 2,
  },
  'CCTV Coverage Sensor': {
    hazardTypes: ['fire', 'explosion', 'flood', 'gasLeak', 'riot', 'intrusion', 'security', 'blockedRoute', 'crowd', 'any'],
    unit: 'visibility score',
    baseline: 100,
    defaultImpact: 0,
    decayRate: 1,
    defaultRange: 20,
    warningThreshold: 40,
    criticalThreshold: 20,
    metricLabel: 'visibility score',
    inverted: true,
    spreadSpeed: 999,
    responseDelay: 1,
  },
};

const DISPLAY_ID_PREFIX = {
  'Heat Sensor': 'HS',
  'Smoke Sensor': 'SM',
  'Fire Sensor': 'FS',
  'Gas Sensor': 'GS',
  'Water Leak Sensor': 'WL',
  'Flood Sensor': 'FL',
  'CCTV Coverage Sensor': 'CCTV',
  'Power Failure Sensor': 'PF',
  'Access Route Sensor': 'AR',
  'Security Sensor': 'SEC',
  'Structural Sensor': 'STR',
  'Temperature Sensor': 'TMP',
  'Humidity Sensor': 'HUM',
  'Air Quality Sensor': 'AQ',
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function isOffline(sensor) {
  return String(sensor?.status ?? '').toLowerCase() === 'offline';
}

function getEffectiveRange(sensor, config) {
  return Number(sensor.range)
    || Number(sensor.effectiveRange)
    || config.defaultRange;
}

function getDisplayId(sensor, index) {
  const prefix = DISPLAY_ID_PREFIX[sensor.type] ?? 'SNS';
  return `${prefix}-${String(index + 1).padStart(3, '0')}`;
}

function getActivationTime(status, distance, config, hazard) {
  if (!['Warning', 'Critical'].includes(status)) return null;
  const startTime = Number(hazard?.startTime) || 0;
  const responseDelay = Number(config.responseDelay) || 0;
  const spreadSpeed = Math.max(Number(config.spreadSpeed) || 1, 0.001);
  return Math.round(startTime + responseDelay + distance / spreadSpeed);
}

function hazardTypeMatches(sensorConfig, hazardType) {
  if (!sensorConfig?.hazardTypes?.length) return false;
  return sensorConfig.hazardTypes.includes('any') || sensorConfig.hazardTypes.includes(hazardType);
}

export function calculateDistance(sensorPosition, hazardPosition) {
  if (!sensorPosition || !hazardPosition) return 0;

  const sx = Number(sensorPosition.x) || 0;
  const hx = Number(hazardPosition.x) || 0;
  const sz = Number(sensorPosition.z) || 0;
  const hz = Number(hazardPosition.z) || 0;
  const hasY = sensorPosition.y != null && hazardPosition.y != null;

  if (!hasY) {
    const dx = sx - hx;
    const dz = sz - hz;
    return Math.sqrt(dx * dx + dz * dz);
  }

  const sy = Number(sensorPosition.y) || 0;
  const hy = Number(hazardPosition.y) || 0;
  const dx = sx - hx;
  const dy = sy - hy;
  const dz = sz - hz;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function calculateSensorResponse(sensor, hazard, timeSeconds = 0, index = 0) {
  const config = SENSOR_RESPONSE_CONFIG[sensor?.type] ?? {
    hazardTypes: ['any'],
    unit: 'risk index',
    baseline: 0,
    defaultImpact: 100,
    decayRate: 8,
    defaultRange: 10,
    warningThreshold: 35,
    criticalThreshold: 70,
    metricLabel: 'response value',
    spreadSpeed: 1,
    responseDelay: 2,
  };

  const hazardType = hazard?.type ?? 'any';
  const displayId = getDisplayId(sensor, index);
  const sensorName = sensor?.name || displayId;
  const displayName = `${sensor?.type ?? 'Sensor'} - ${displayId}`;
  const distance = calculateDistance(sensor?.position, hazard?.position);
  const effectiveRange = getEffectiveRange(sensor, config);
  const attenuation = Math.exp(-distance / config.decayRate);
  const hazardImpact = Number(hazard?.intensity) || config.defaultImpact;
  const canDetect = hazardTypeMatches(config, hazardType);
  const outsideRange = distance > effectiveRange;

  if (isOffline(sensor)) {
    return {
      sensorId: sensor?.id,
      sensorName,
      displayId,
      displayName,
      sensorType: sensor?.type,
      distance: round(distance),
      distanceMetres: round(distance),
      effectiveRange,
      calculatedValue: null,
      unit: config.unit,
      warningThreshold: config.warningThreshold,
      criticalThreshold: config.criticalThreshold,
      status: 'Offline',
      activationTime: null,
      responsePercent: 0,
      explanation: `${sensor?.type ?? 'Sensor'} ${sensorName} is offline and cannot calculate a response.`,
    };
  }

  if (!canDetect) {
    return {
      sensorId: sensor?.id,
      sensorName,
      displayId,
      displayName,
      sensorType: sensor?.type,
      distance: round(distance),
      distanceMetres: round(distance),
      effectiveRange,
      calculatedValue: null,
      unit: config.unit,
      warningThreshold: config.warningThreshold,
      criticalThreshold: config.criticalThreshold,
      status: 'Unsuitable',
      activationTime: null,
      responsePercent: 0,
      explanation: `${sensor?.type ?? 'Sensor'} ${sensorName} is not configured to detect ${hazardType} hazards.`,
    };
  }

  let calculatedValue;
  let responsePercent;
  let status;

  if (config.inverted) {
    calculatedValue = clamp(100 * (1 - distance / effectiveRange), 0, 100);
    responsePercent = round(calculatedValue);
    if (outsideRange) status = 'Out of Range';
    else if (calculatedValue < 40) status = 'Critical';
    else if (calculatedValue < 60) status = 'Warning';
    else status = 'Normal';
  } else {
    calculatedValue = config.baseline + hazardImpact * attenuation;
    responsePercent = round(clamp((calculatedValue / config.criticalThreshold) * 100, 0, 100));
    if (calculatedValue >= config.criticalThreshold) status = 'Critical';
    else if (calculatedValue >= config.warningThreshold) status = 'Warning';
    else if (outsideRange) status = 'Out of Range';
    else status = 'Normal';
  }

  const activationTime = getActivationTime(status, distance, config, hazard);
  const roundedValue = round(calculatedValue);
  const roundedDistance = round(distance);
  const explanation = buildExplanation({
    sensor,
    sensorName,
    hazardType,
    config,
    distance: roundedDistance,
    effectiveRange,
    calculatedValue: roundedValue,
    status,
    outsideRange,
  });

  return {
    sensorId: sensor?.id,
    sensorName,
    displayId,
    displayName,
    sensorType: sensor?.type,
    distance: roundedDistance,
    distanceMetres: roundedDistance,
    effectiveRange,
    calculatedValue: roundedValue,
    unit: config.unit,
    warningThreshold: config.warningThreshold,
    criticalThreshold: config.criticalThreshold,
    status,
    activationTime,
    responsePercent,
    explanation,
  };
}

export function calculateAllSensorResponses(sensors, hazard, timeSeconds = 0) {
  if (!hazard?.position) return [];
  const typeCounts = {};
  return (sensors ?? []).map((sensor) => {
    typeCounts[sensor.type] = (typeCounts[sensor.type] ?? 0) + 1;
    return calculateSensorResponse(sensor, hazard, timeSeconds, typeCounts[sensor.type] - 1);
  });
}

function buildExplanation({ sensor, sensorName, hazardType, config, distance, effectiveRange, calculatedValue, status, outsideRange }) {
  if (outsideRange && status === 'Out of Range') {
    return `${sensor.type} ${sensorName} is ${distance} m from the ${hazardType} source, outside its ${effectiveRange} m effective range. Calculated ${config.metricLabel} is ${calculatedValue} ${config.unit}.`;
  }

  if (config.inverted) {
    return `${sensor.type} ${sensorName} is ${distance} m from the ${hazardType} source. Calculated visibility score is ${calculatedValue} using distance-based visibility, giving status ${status}.`;
  }

  if (status === 'Critical') {
    return `${sensor.type} ${sensorName} is ${distance} m from the ${hazardType} source. Calculated ${config.metricLabel} is ${calculatedValue} ${config.unit}, exceeding the critical threshold of ${config.criticalThreshold} ${config.unit}.`;
  }

  if (status === 'Warning') {
    return `${sensor.type} ${sensorName} is ${distance} m from the ${hazardType} source. Calculated ${config.metricLabel} is ${calculatedValue} ${config.unit}, exceeding the warning threshold of ${config.warningThreshold} ${config.unit} but below the critical threshold of ${config.criticalThreshold} ${config.unit}.`;
  }

  return `${sensor.type} ${sensorName} is ${distance} m from the ${hazardType} source. Calculated ${config.metricLabel} is ${calculatedValue} ${config.unit}, below the warning threshold of ${config.warningThreshold} ${config.unit}.`;
}
