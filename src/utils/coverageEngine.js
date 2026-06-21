import {
  CCTV_DEFAULT_FOV_DEGREES,
  DEFAULT_COVERAGE_ZONES,
  DEFAULT_MODEL_AREA_M2,
  DEFAULT_ROUTE_WIDTH_M,
  getSensorCoverageConfig,
} from './sensorCoverageConfig.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance2D(a, b) {
  if (!a || !b) return Infinity;
  const dx = (Number(a.x) || 0) - (Number(b.x) || 0);
  const dz = (Number(a.z) || 0) - (Number(b.z) || 0);
  return Math.sqrt(dx * dx + dz * dz);
}

function getRange(sensor) {
  const config = getSensorCoverageConfig(sensor?.type);
  return Number(sensor?.range)
    || Number(sensor?.effectiveRange)
    || Number(sensor?.coverageRadiusMetres)
    || config.defaultRange;
}

function getModelArea(modelInfo, projectSettings) {
  const requiredArea = Number(projectSettings?.requiredAreaM2);
  if (requiredArea > 0) return requiredArea;
  const dims = modelInfo?.dimensions;
  if (dims?.width && dims?.depth) return dims.width * dims.depth;
  return DEFAULT_MODEL_AREA_M2;
}

function estimateArea(range, shape) {
  if (shape === 'cone') {
    const fovRadians = (CCTV_DEFAULT_FOV_DEGREES * Math.PI) / 180;
    return 0.5 * range * range * fovRadians;
  }
  if (shape === 'asset-zone') return Math.PI * range * range * 0.35;
  if (shape === 'route-segment') return range * DEFAULT_ROUTE_WIDTH_M;
  return Math.PI * range * range;
}

function normalizeZones(zones) {
  return zones?.length ? zones : DEFAULT_COVERAGE_ZONES;
}

function getGapSeverity(zone, missingSensors) {
  const highSensors = ['Fire Sensor', 'Smoke Sensor', 'Gas Sensor', 'Access Route Sensor', 'Power Failure Sensor'];
  if (missingSensors.some((sensorType) => highSensors.includes(sensorType))) return 'High';
  if (zone.riskCategory === 'Fire' || zone.riskCategory === 'Evacuation') return 'High';
  if (missingSensors.some((sensorType) => ['CCTV Coverage Sensor', 'Air Quality Sensor', 'Water Leak Sensor', 'Flood Sensor'].includes(sensorType))) return 'Medium';
  return 'Low';
}

function getSeverityBadge(severity) {
  if (severity === 'High') return 3;
  if (severity === 'Medium') return 2;
  return 1;
}

const SENSOR_PRIORITY = [
  'Smoke Sensor',
  'Heat Sensor',
  'Fire Sensor',
  'Gas Sensor',
  'Access Route Sensor',
  'Power Failure Sensor',
  'CCTV Coverage Sensor',
  'Water Leak Sensor',
  'Flood Sensor',
  'Security Sensor',
  'Air Quality Sensor',
  'Structural Sensor',
  'Temperature Sensor',
  'Humidity Sensor',
];

const ZONE_PRIORITY = [
  'Electrical Room',
  'Plant Room',
  'Main Corridor',
  'Emergency Exit',
  'Public Area',
  'Lower Service Area',
  'Main Entrance',
];

const RISK_PRIORITY = ['Fire', 'Evacuation', 'Gas Leak', 'Infrastructure', 'Crowd Safety', 'Security', 'Flood', 'Environmental', 'Structural'];

const RISK_RECOMMENDATION_PURPOSE = {
  Fire: 'to improve fire detection, heat monitoring, and response confidence.',
  Evacuation: 'to improve route availability monitoring and evacuation confidence.',
  Security: 'to improve intrusion detection and surveillance coverage.',
  'Crowd Safety': 'to improve public-area monitoring, smoke detection, and occupant safety.',
  Flood: 'to improve early water ingress and flood-risk detection.',
  Environmental: 'to improve indoor environmental monitoring and ventilation insight.',
  Infrastructure: 'to improve resilience monitoring and critical-system continuity.',
  Structural: 'to improve structural movement and vibration monitoring.',
};

const SENSOR_RECOMMENDATION_PURPOSE = {
  'Smoke Sensor': 'improves evacuation smoke detection',
  'Heat Sensor': 'strengthens high-risk fire monitoring',
  'Fire Sensor': 'improves multi-criteria fire confirmation',
  'Gas Sensor': 'supports hazardous-atmosphere detection',
  'Access Route Sensor': 'improves evacuation-route validation',
  'Power Failure Sensor': 'improves critical-system resilience',
  'CCTV Coverage Sensor': 'improves surveillance coverage and incident review',
  'Water Leak Sensor': 'improves early leak detection',
  'Flood Sensor': 'improves flood-risk detection',
  'Security Sensor': 'improves intrusion detection',
  'Air Quality Sensor': 'improves indoor environmental monitoring',
  'Structural Sensor': 'improves movement and vibration monitoring',
  'Temperature Sensor': 'improves environmental temperature monitoring',
  'Humidity Sensor': 'improves moisture-risk monitoring',
};

export function formatList(items) {
  if (!items?.length) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function priorityIndex(list, value) {
  const index = list.indexOf(value);
  return index === -1 ? list.length : index;
}

function recommendationPurpose(riskCategory) {
  return RISK_RECOMMENDATION_PURPOSE[riskCategory] ?? `to improve ${String(riskCategory).toLowerCase()} coverage.`;
}

export function calculateSensorCoverage(sensor) {
  const config = getSensorCoverageConfig(sensor?.type);
  const range = getRange(sensor);
  const coveredAreaEstimate = estimateArea(range, config.coverageShape);

  return {
    sensorId: sensor?.id,
    sensorName: sensor?.name,
    sensorType: sensor?.type,
    range,
    coverageShape: config.coverageShape,
    coveredAreaEstimate,
    riskCategories: config.riskCategories,
    coverageQuality: range >= config.defaultRange ? 'Nominal' : 'Reduced',
    overlapCount: 0,
    explanation: `${sensor?.type ?? 'Sensor'} uses ${config.coverageShape} coverage with an effective range of ${range} m.`,
  };
}

export function calculateAllCoverage(sensors) {
  const coverages = (sensors ?? []).map(calculateSensorCoverage);
  return coverages.map((coverage, index) => {
    const sensor = sensors[index];
    const overlapCount = coverages.filter((other, otherIndex) => {
      if (otherIndex === index) return false;
      const otherSensor = sensors[otherIndex];
      const sharedRisk = coverage.riskCategories.some((risk) => other.riskCategories.includes(risk));
      if (!sharedRisk) return false;
      const avgRange = (coverage.range + other.range) / 2;
      return distance2D(sensor.position, otherSensor.position) < avgRange * 0.5;
    }).length;
    return { ...coverage, overlapCount };
  });
}

export function detectCoverageGaps(sensors, zones) {
  const normalizedZones = normalizeZones(zones);
  return normalizedZones
    .map((zone) => {
      const missingSensors = zone.requiredSensors.filter((sensorType) => {
        const config = getSensorCoverageConfig(sensorType);
        return !(sensors ?? []).some((sensor) => (
          sensor.type === sensorType
          && distance2D(sensor.position, zone.position) <= (Number(sensor.range) || Number(sensor.effectiveRange) || Number(sensor.coverageRadiusMetres) || config.defaultRange)
        ));
      });

      if (missingSensors.length === 0) return null;
      const severity = getGapSeverity(zone, missingSensors);
      return {
        zoneName: zone.name,
        zoneType: zone.type,
        riskCategory: zone.riskCategory,
        missingSensors,
        severity,
        recommendation: `Add ${formatList(missingSensors)} near ${zone.name} ${recommendationPurpose(zone.riskCategory)}`,
        confidence: zone.position ? 'Medium' : 'Low',
      };
    })
    .filter(Boolean)
    .sort((a, b) => getSeverityBadge(b.severity) - getSeverityBadge(a.severity));
}

export function recommendAdditionalSensors(gaps, sensors = []) {
  if (typeof gaps === 'string') {
    const sensorType = gaps;
    const coveragePercentage = Number(sensors) || 0;
    if (coveragePercentage > 90) return 'Coverage is strong. Maintain sensor positions and verify against the real installation.';
    const placementHints = {
      'Flood Sensor': 'low level areas, basement areas, drainage points and water entry points',
      'Water Leak Sensor': 'pipe runs, risers, tanks and wet plant areas',
      'Heat Sensor': 'plant rooms, electrical rooms, boiler rooms, server rooms and machinery areas',
      'Smoke Sensor': 'escape routes, enclosed rooms, corridors and high risk fire zones',
      'Security Sensor': 'entrances, loading bays, blind spots and external access points',
      'CCTV Coverage Sensor': 'entrances, perimeters, loading bays and blind spots',
      'Structural Sensor': 'beams, columns, roof structure and high load zones',
      'Access Route Sensor': 'evacuation paths, exits, stairwells and corridors',
    };
    const hint = placementHints[sensorType] || 'the least covered parts of the zone';
    if (coveragePercentage <= 40) return `Coverage is poor. Add more sensors focusing on ${hint}, or increase sensor range if technically valid.`;
    if (coveragePercentage <= 70) return `Coverage is partial. Add at least one more sensor near ${hint}, spaced away from existing sensors.`;
    return `Coverage is good but not complete. Consider one additional sensor covering ${hint}.`;
  }

  const existing = new Set((sensors ?? []).map((sensor) => `${sensor.type}:${(sensor.linkedZone || '').toLowerCase()}`));
  const seen = new Set();
  const recommendations = [];
  const sortedGaps = [...(gaps ?? [])].sort((a, b) => {
    const severityDelta = getSeverityBadge(b.severity) - getSeverityBadge(a.severity);
    if (severityDelta) return severityDelta;
    const riskDelta = priorityIndex(RISK_PRIORITY, a.riskCategory) - priorityIndex(RISK_PRIORITY, b.riskCategory);
    if (riskDelta) return riskDelta;
    return priorityIndex(ZONE_PRIORITY, a.zoneName) - priorityIndex(ZONE_PRIORITY, b.zoneName);
  });
  const repeatedTypes = new Set();

  for (const gap of sortedGaps) {
    const missingSensors = [...gap.missingSensors]
      .sort((a, b) => priorityIndex(SENSOR_PRIORITY, a) - priorityIndex(SENSOR_PRIORITY, b));
    for (const sensorType of missingSensors) {
      const key = `${sensorType}:${gap.zoneName}`;
      if (seen.has(key) || existing.has(`${sensorType}:${gap.zoneName.toLowerCase()}`)) continue;
      if (repeatedTypes.has(sensorType) && recommendations.length < 5 && gap.severity !== 'High') continue;
      seen.add(key);
      repeatedTypes.add(sensorType);
      recommendations.push({
        sensorType,
        zoneName: gap.zoneName,
        severity: gap.severity,
        text: `Add ${sensorType} near ${gap.zoneName} — ${SENSOR_RECOMMENDATION_PURPOSE[sensorType] ?? `improves ${gap.riskCategory.toLowerCase()} coverage`}.`,
      });
      if (recommendations.length >= 8) return recommendations;
    }
  }
  return recommendations;
}

export function calculateCoverageSummary(sensors, zones, options = {}) {
  const coverage = calculateAllCoverage(sensors ?? []);
  const overlapCount = coverage.reduce((sum, item) => sum + item.overlapCount, 0) / 2;
  const grossArea = coverage.reduce((sum, item) => sum + item.coveredAreaEstimate, 0);
  const overlapPenalty = Math.min(grossArea * 0.5, grossArea * overlapCount * 0.2);
  const estimatedCoveredArea = Math.max(0, grossArea - overlapPenalty);
  const modelArea = getModelArea(options.modelInfo, options.projectSettings);
  const estimatedCoveragePercent = clamp((estimatedCoveredArea / modelArea) * 100, 0, 100);
  const gaps = detectCoverageGaps(sensors ?? [], zones);
  const recommendations = recommendAdditionalSensors(gaps, sensors);

  const coverageByRiskCategory = {};
  for (const item of coverage) {
    for (const riskCategory of item.riskCategories) {
      coverageByRiskCategory[riskCategory] = (coverageByRiskCategory[riskCategory] ?? 0) + item.coveredAreaEstimate;
    }
  }

  return {
    totalSensors: sensors?.length ?? 0,
    estimatedCoveredArea,
    estimatedCoveragePercent,
    overlapCount: Math.round(overlapCount),
    uncoveredZoneCount: gaps.length,
    highestUncoveredRisk: gaps[0]?.severity ?? 'None',
    coverageByRiskCategory,
    gaps,
    recommendations,
    sensorCoverage: coverage,
    modelArea,
  };
}

// Legacy helpers retained for existing components.
export function calculateSensorCoverageArea(sensor) {
  return calculateSensorCoverage(sensor).coveredAreaEstimate;
}

export function calculateTotalCoverageArea(sensors, sensorType = 'All') {
  return (sensors ?? [])
    .filter((s) => sensorType === 'All' || s.type === sensorType)
    .reduce((sum, s) => sum + calculateSensorCoverageArea(s), 0);
}

export function calculateCoveragePercentage(totalCoverageArea, requiredArea) {
  if (!requiredArea || requiredArea <= 0) return 0;
  return (totalCoverageArea / requiredArea) * 100;
}

export function calculateCoverageStatus(coveragePercentage) {
  if (coveragePercentage <= 40) return 'Poor coverage';
  if (coveragePercentage <= 70) return 'Partial coverage';
  if (coveragePercentage <= 90) return 'Good coverage';
  return 'Strong coverage';
}

export function estimateAdditionalSensorsNeeded(requiredArea, coveredArea, averageSensorCoverageArea) {
  if (!averageSensorCoverageArea || averageSensorCoverageArea <= 0) return 0;
  const remaining = Math.max(0, requiredArea - coveredArea);
  return Math.ceil(remaining / averageSensorCoverageArea);
}

export function identifyCoverageGaps(sensors, selectedZone, sensorType = 'All') {
  const gaps = detectCoverageGaps(
    sensorType === 'All' ? sensors : (sensors ?? []).filter((sensor) => sensor.type === sensorType)
  );
  if (selectedZone) {
    return gaps.filter((gap) => gap.zoneName.toLowerCase() === selectedZone.toLowerCase())
      .map((gap) => gap.recommendation);
  }
  return gaps.map((gap) => gap.recommendation);
}
