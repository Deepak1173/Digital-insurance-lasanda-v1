// Refactored sensor panel — three tabs: Place | Edit | Coverage.
// Replaces the previous single-section layout that combined all three concerns.

import { useState } from 'react';
import {
  SENSOR_TYPES,
  SENSITIVITY_LEVELS,
  SENSOR_STATUSES,
  INSTALLATION_PRIORITIES,
  getSensorSpecifications,
  getSensorTypeMeta,
} from '../data/sensorTypes.js';
import { RISK_CATEGORIES } from '../data/riskCategories.js';
import {
  calculateSensorCoverageArea,
  calculateCoverageSummary,
  formatList,
} from '../utils/coverageEngine.js';

function Field({ label, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

function TabBar({ active, onChange }) {
  return (
    <div className="sensor-tabs">
      {['Place', 'Edit', 'Coverage'].map((t) => (
        <button
          key={t}
          className={`sensor-tab ${active === t ? 'active' : ''}`}
          onClick={() => onChange(t)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

function SensorSpecificationCard({ sensorType }) {
  const specifications = getSensorSpecifications(sensorType);

  return (
    <section className="sensor-spec-card" aria-label="Sensor specifications">
      <h3>Specification</h3>
      {specifications ? (
        <div className="sensor-spec-table-wrap">
          <table className="sensor-spec-table">
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {specifications.map(({ field, value }) => (
                <tr key={field}>
                  <th scope="row">{field}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="sensor-spec-fallback">Specifications unavailable for this sensor type.</p>
      )}
    </section>
  );
}

// ---- Place tab ----
function PlaceTab({ sensors, selectedSensor, interactionMode, onTogglePlaceMode, onSelect, onClearAll, selectedTypeForPlace, onSelectedTypeChange }) {
  const placing = interactionMode === 'place';

  return (
    <div>
      <Field label="Sensor type to place">
        <select value={selectedTypeForPlace} onChange={(e) => onSelectedTypeChange(e.target.value)}>
          {SENSOR_TYPES.map((t) => (
            <option key={t.label} value={t.label}>{t.label}</option>
          ))}
        </select>
      </Field>
      <p className="hint">
        {getSensorTypeMeta(selectedTypeForPlace).guidance}
      </p>
      <SensorSpecificationCard sensorType={selectedTypeForPlace} />
      <button
        className={placing ? 'btn btn-active' : 'btn btn-primary'}
        style={{ width: '100%', margin: '10px 0' }}
        onClick={onTogglePlaceMode}
      >
        {placing ? 'Placing… click model to drop sensor' : '+ Place sensor on model'}
      </button>

      {sensors.length === 0 ? (
        <p className="muted">No sensors yet. Place a sensor above, then click the 3D model.</p>
      ) : (
        <>
          <p className="info-label" style={{ marginBottom: 4 }}>Placed sensors ({sensors.length})</p>
          <ul className="sensor-list">
            {sensors.map((s) => {
              const meta = getSensorTypeMeta(s.type);
              return (
                <li
                  key={s.id}
                  className={s.id === selectedSensor?.id ? 'sensor-item selected' : 'sensor-item'}
                  onClick={() => onSelect(s.id)}
                >
                  <span className="dot" style={{ background: meta.color }} />
                  <span className="sensor-name">{s.name}</span>
                  <span className="sensor-meta">{s.type} · {s.coverageRadiusMetres} m</span>
                </li>
              );
            })}
          </ul>
          <button className="btn btn-danger-ghost btn-small" style={{ marginTop: 6 }} onClick={onClearAll}>
            Clear all sensors
          </button>
        </>
      )}
    </div>
  );
}

// ---- Edit tab ----
function EditTab({ selectedSensor, onUpdate, onDelete }) {
  const [savedFlash, setSavedFlash] = useState(false);

  if (!selectedSensor) {
    return <p className="muted">Select a sensor from the Place tab to edit its properties.</p>;
  }

  const set = (patch) => onUpdate(selectedSensor.id, patch);

  const handleTypeChange = (type) => {
    const meta = getSensorTypeMeta(type);
    set({ type, riskCategory: meta.riskCategory });
  };

  const flashSaved = () => {
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  };

  return (
    <div className="sensor-form">
      <p className="hint" style={{ marginBottom: 8 }}>
        Editing: <strong>{selectedSensor.id}</strong>
      </p>

      <Field label="Sensor name">
        <input value={selectedSensor.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>

      <div className="field-grid">
        <Field label="Sensor type">
          <select value={selectedSensor.type} onChange={(e) => handleTypeChange(e.target.value)}>
            {SENSOR_TYPES.map((t) => (
              <option key={t.label} value={t.label}>{t.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Coverage radius (m)">
          <input
            type="number" min="0" step="0.5"
            value={selectedSensor.coverageRadiusMetres}
            onChange={(e) => set({ coverageRadiusMetres: parseFloat(e.target.value) || 0 })}
          />
        </Field>
      </div>

      <div className="field-grid">
        <Field label="Sensitivity">
          <select value={selectedSensor.sensitivity} onChange={(e) => set({ sensitivity: e.target.value })}>
            {SENSITIVITY_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select value={selectedSensor.status} onChange={(e) => set({ status: e.target.value })}>
            {SENSOR_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>

      <div className="field-grid">
        <Field label="Linked zone">
          <input value={selectedSensor.linkedZone}
            onChange={(e) => set({ linkedZone: e.target.value })} placeholder="e.g. Plant Room" />
        </Field>
        <Field label="Installation priority">
          <select value={selectedSensor.installationPriority}
            onChange={(e) => set({ installationPriority: e.target.value })}>
            {INSTALLATION_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Risk category">
        <select value={selectedSensor.riskCategory} onChange={(e) => set({ riskCategory: e.target.value })}>
          {RISK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>

      <Field label="Notes">
        <textarea rows={2} value={selectedSensor.notes}
          onChange={(e) => set({ notes: e.target.value })} />
      </Field>

      <label className="toggle-row">
        <input type="checkbox" checked={selectedSensor.coverageVisible}
          onChange={(e) => set({ coverageVisible: e.target.checked })} />
        Show coverage zone in 3D view
      </label>

      <p className="hint">
        Position: x {selectedSensor.position.x.toFixed(2)}, y {selectedSensor.position.y.toFixed(2)},
        z {selectedSensor.position.z.toFixed(2)}
      </p>

      <div className="field-row">
        <button className="btn btn-primary btn-small" onClick={flashSaved}>
          {savedFlash ? 'Saved ✓' : 'Save changes'}
        </button>
        <button className="btn btn-danger btn-small" onClick={() => onDelete(selectedSensor.id)}>
          Delete
        </button>
      </div>
      <p className="hint">Changes apply live and auto-save in your browser.</p>
    </div>
  );
}

// ---- Coverage tab ----
function CoverageTab({ sensors, projectSettings, onChangeSettings }) {
  const { zoneName, requiredAreaM2, coverageSensorType } = projectSettings;
  const requiredArea = Number(requiredAreaM2) || 0;

  const filtered = sensors.filter((s) => coverageSensorType === 'All' || s.type === coverageSensorType);
  const totalCoverage = calculateTotalCoverageArea(sensors, coverageSensorType);
  const pct = calculateCoveragePercentage(totalCoverage, requiredArea);
  const status = calculateCoverageStatus(pct);
  const gaps = identifyCoverageGaps(sensors, zoneName, coverageSensorType);
  const avgArea = filtered.length > 0
    ? totalCoverage / filtered.length
    : (() => {
        const r = coverageSensorType === 'All' ? 3 : getSensorTypeMeta(coverageSensorType).defaultRadiusMetres;
        return Math.PI * r * r;
      })();
  const additional = estimateAdditionalSensorsNeeded(requiredArea, totalCoverage, avgArea);
  const recommendation = recommendAdditionalSensors(coverageSensorType, pct);

  const set = (patch) => onChangeSettings({ ...projectSettings, ...patch });

  const statusBadge = (s) => {
    switch (s) {
      case 'Poor coverage':    return 'badge badge-high';
      case 'Partial coverage': return 'badge badge-medium';
      case 'Good coverage':    return 'badge badge-good';
      default:                 return 'badge badge-low';
    }
  };

  return (
    <div>
      <div className="field-grid">
        <div className="field">
          <label>Selected zone</label>
          <input value={zoneName} onChange={(e) => set({ zoneName: e.target.value })} />
        </div>
        <div className="field">
          <label>Required area (m²)</label>
          <input type="number" min="0" value={requiredAreaM2}
            onChange={(e) => set({ requiredAreaM2: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label>Sensor type filter</label>
        <select value={coverageSensorType} onChange={(e) => set({ coverageSensorType: e.target.value })}>
          <option value="All">All sensor types</option>
          {SENSOR_TYPES.map((t) => <option key={t.label} value={t.label}>{t.label}</option>)}
        </select>
      </div>

      <div className="info-row">
        <span className="info-label">Sensors counted</span>
        <span className="info-value">{filtered.length}</span>
      </div>
      <div className="info-row">
        <span className="info-label">Total coverage</span>
        <span className="info-value">{totalCoverage.toFixed(2)} m²</span>
      </div>
      <div className="info-row">
        <span className="info-label">Coverage %</span>
        <span className="info-value">{requiredArea > 0 ? `${Math.min(pct, 999).toFixed(1)}%` : '—'}</span>
      </div>
      <div className="info-row">
        <span className="info-label">Status</span>
        <span className={statusBadge(status)}>{requiredArea > 0 ? status : 'Set required area'}</span>
      </div>
      <div className="info-row">
        <span className="info-label">Suggested additional</span>
        <span className="info-value">{requiredArea > 0 ? additional : '—'}</span>
      </div>

      {gaps.length > 0 && (
        <div className="gap-list">
          <span className="info-label">Coverage gaps</span>
          <ul>{gaps.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </div>
      )}

      {requiredArea > 0 && <p className="recommendation-text">{recommendation}</p>}

      {filtered.length > 0 && (
        <details className="details" style={{ marginTop: 10 }}>
          <summary>Per-sensor coverage</summary>
          <ul className="plain-list">
            {filtered.map((s) => (
              <li key={s.id}>
                {s.name}: {calculateSensorCoverageArea(s).toFixed(2)} m²
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function CoverageTabV2({ sensors, projectSettings, onChangeSettings, modelInfo }) {
  const { zoneName, requiredAreaM2, coverageSensorType } = projectSettings;
  const hasSelectedZone = Boolean(zoneName?.trim());
  const hasSensorFilter = coverageSensorType !== 'All';
  const coverageLabel = hasSelectedZone && hasSensorFilter
    ? 'Selected-zone filtered coverage'
    : hasSelectedZone
      ? 'Selected-zone coverage'
      : hasSensorFilter
        ? 'Filtered sensor coverage'
        : 'Estimated whole-model coverage';
  const coverageNote = hasSelectedZone || hasSensorFilter
    ? 'Coverage percentage reflects the current selected zone and/or sensor filter. Risk-zone gaps are calculated across the wider model.'
    : 'Coverage percentage is an estimated whole-model geometric coverage value based on configured sensor ranges.';
  const filtered = sensors.filter((s) => coverageSensorType === 'All' || s.type === coverageSensorType);
  const summary = calculateCoverageSummary(filtered, null, { modelInfo, projectSettings });
  const topGaps = summary.gaps.slice(0, 5);
  const topRecommendations = summary.recommendations.slice(0, 5);
  const riskRows = ['Fire', 'Flood', 'Security', 'Environmental', 'Evacuation', 'Infrastructure', 'Structural']
    .map((risk) => {
      const area = Object.entries(summary.coverageByRiskCategory)
        .filter(([category]) => category.toLowerCase().includes(risk.toLowerCase()))
        .reduce((sum, [, value]) => sum + value, 0);
      return [risk, Math.min((area / summary.modelArea) * 100, 100)];
    });

  const set = (patch) => onChangeSettings({ ...projectSettings, ...patch });
  const statusBadge = (severity) => {
    switch (severity) {
      case 'High':   return 'badge badge-high';
      case 'Medium': return 'badge badge-medium';
      case 'None':   return 'badge badge-low';
      default:       return 'badge badge-low';
    }
  };

  return (
    <div>
      <div className="field-grid">
        <Field label="Selected zone">
          <input value={zoneName} onChange={(e) => set({ zoneName: e.target.value })} />
        </Field>
        <Field label="Required area (m²)">
          <input type="number" min="0" value={requiredAreaM2}
            onChange={(e) => set({ requiredAreaM2: e.target.value })} />
        </Field>
      </div>

      <Field label="Sensor type filter">
        <select value={coverageSensorType} onChange={(e) => set({ coverageSensorType: e.target.value })}>
          <option value="All">All sensor types</option>
          {SENSOR_TYPES.map((t) => <option key={t.label} value={t.label}>{t.label}</option>)}
        </select>
      </Field>

      <div className="info-row"><span className="info-label">Total sensors</span><span className="info-value">{summary.totalSensors}</span></div>
      <div className="info-row"><span className="info-label">{coverageLabel}</span><span className="info-value">{summary.estimatedCoveragePercent.toFixed(1)}%</span></div>
      <div className="info-row"><span className="info-label">Covered area estimate</span><span className="info-value">{summary.estimatedCoveredArea.toFixed(1)} m²</span></div>
      <div className="info-row"><span className="info-label">Overlap count</span><span className="info-value">{summary.overlapCount}</span></div>
      <div className="info-row"><span className="info-label">Risk-zone gaps</span><span className="info-value">{summary.uncoveredZoneCount}</span></div>
      <div className="info-row"><span className="info-label">Highest uncovered risk</span><span className={statusBadge(summary.highestUncoveredRisk)}>{summary.highestUncoveredRisk}</span></div>
      <p className="hint coverage-context-note">{coverageNote}</p>

      <p className="info-label" style={{ marginTop: 10 }}>Coverage by risk category</p>
      <div className="coverage-category-grid">
        {riskRows.map(([risk, pct]) => (
          <div key={risk} className="coverage-category-row">
            <span>{risk}</span>
            <strong>{pct.toFixed(1)}%</strong>
          </div>
        ))}
      </div>
      <p className="hint">Risk coverage is based on placed sensor categories and effective range assumptions.</p>

      {topGaps.length > 0 && (
        <div className="coverage-gap-cards">
          <span className="info-label">Coverage gaps</span>
          {topGaps.map((gap) => (
            <div key={`${gap.zoneName}-${gap.missingSensors.join('-')}`} className="coverage-gap-card">
              <div className="coverage-gap-head">
                <strong>{gap.zoneName}</strong>
                <span className={statusBadge(gap.severity)}>{gap.severity}</span>
              </div>
              <p>Risk: {gap.riskCategory}</p>
              <p>Missing within effective zone range: {formatList(gap.missingSensors)}</p>
              <p className="muted">Recommendation: {gap.recommendation}</p>
            </div>
          ))}
          {summary.gaps.length > topGaps.length && (
            <p className="hint">{summary.gaps.length - topGaps.length} additional gap(s) hidden.</p>
          )}
          <p className="hint">Coverage gaps are zone-specific. A sensor type may still appear as missing if existing sensors are outside the zone's effective range.</p>
        </div>
      )}

      {topRecommendations.length > 0 && (
        <div className="recommendation-text">
          <strong>Recommended additions</strong>
          <ol className="coverage-rec-list">
            {topRecommendations.map((rec, index) => (
              <li key={`${rec.sensorType}-${rec.zoneName}`}>{index + 1}. {rec.text}</li>
            ))}
          </ol>
        </div>
      )}

      {filtered.length > 0 && (
        <details className="details" style={{ marginTop: 10 }}>
          <summary>Per-sensor coverage</summary>
          <ul className="plain-list">
            {filtered.map((s) => (
              <li key={s.id}>{s.name}: {calculateSensorCoverageArea(s).toFixed(2)} m²</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// ---- Main export ----
export default function SensorPanel({
  sensors,
  selectedSensor,
  interactionMode,
  projectSettings,
  modelInfo,
  onSelect,
  onUpdate,
  onDelete,
  onTogglePlaceMode,
  onClearAll,
  onChangeProjectSettings,
  selectedTypeForPlace,
  onSelectedTypeChange,
}) {
  const [activeTab, setActiveTab] = useState('Place');

  return (
    <section className="card">
      <h2 className="card-title">Virtual sensors</h2>
      <TabBar active={activeTab} onChange={setActiveTab} />

      <div className="tab-body">
        {activeTab === 'Place' && (
          <PlaceTab
            sensors={sensors}
            selectedSensor={selectedSensor}
            interactionMode={interactionMode}
            onTogglePlaceMode={onTogglePlaceMode}
            onSelect={onSelect}
            onClearAll={onClearAll}
            selectedTypeForPlace={selectedTypeForPlace}
            onSelectedTypeChange={onSelectedTypeChange}
          />
        )}
        {activeTab === 'Edit' && (
          <EditTab
            selectedSensor={selectedSensor}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
        )}
        {activeTab === 'Coverage' && (
          <CoverageTabV2
            sensors={sensors}
            projectSettings={projectSettings}
            modelInfo={modelInfo}
            onChangeSettings={onChangeProjectSettings}
          />
        )}
      </div>
    </section>
  );
}
