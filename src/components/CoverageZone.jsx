import * as THREE from 'three';
import { convertMetresToModelUnits } from '../utils/scaleUtils.js';
import { getSensorTypeMeta } from '../data/sensorTypes.js';
import { CCTV_DEFAULT_FOV_DEGREES, DEFAULT_ROUTE_WIDTH_M, getSensorCoverageConfig } from '../utils/sensorCoverageConfig.js';

function SectorGeometry({ radius, fovDegrees }) {
  const shape = new THREE.Shape();
  const half = ((fovDegrees * Math.PI) / 180) / 2;
  shape.moveTo(0, 0);
  shape.lineTo(Math.sin(-half) * radius, Math.cos(-half) * radius);
  shape.absarc(0, 0, radius, Math.PI / 2 - half, Math.PI / 2 + half, false);
  shape.lineTo(0, 0);
  return <shapeGeometry args={[shape, 32]} />;
}

// Transparent coverage volume around a sensor. Radius is defined in metres and
// converted to model units with the confirmed scale factor, so the visual size
// always reflects real-world distance.
export default function CoverageZone({ sensor, scaleFactor }) {
  const meta = getSensorTypeMeta(sensor.type);
  const config = getSensorCoverageConfig(sensor.type);
  const radiusMetres = Number(sensor.range)
    || Number(sensor.effectiveRange)
    || Number(sensor.coverageRadiusMetres)
    || config.defaultRange;
  const radius = convertMetresToModelUnits(radiusMetres, scaleFactor);
  if (radius <= 0) return null;
  const pos = [sensor.position.x, sensor.position.y, sensor.position.z];
  const floorLike = ['floor-disc', 'route-segment', 'asset-zone', 'cone'].includes(config.coverageShape) || meta.floorBased;

  if (config.coverageShape === 'cone') {
    return (
      <group position={pos} rotation-x={-Math.PI / 2}>
        <mesh raycast={() => null}>
          <SectorGeometry radius={radius} fovDegrees={CCTV_DEFAULT_FOV_DEGREES} />
          <meshBasicMaterial color={meta.color} transparent opacity={0.2} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh raycast={() => null}>
          <ringGeometry args={[radius * 0.985, radius, 48, 1, Math.PI / 2 - (CCTV_DEFAULT_FOV_DEGREES * Math.PI / 180) / 2, CCTV_DEFAULT_FOV_DEGREES * Math.PI / 180]} />
          <meshBasicMaterial color={meta.color} transparent opacity={0.75} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    );
  }

  if (config.coverageShape === 'route-segment') {
    const width = convertMetresToModelUnits(DEFAULT_ROUTE_WIDTH_M, scaleFactor);
    return (
      <group position={pos} rotation-x={-Math.PI / 2}>
        <mesh raycast={() => null}>
          <planeGeometry args={[width, radius * 2]} />
          <meshBasicMaterial color={meta.color} transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={pos}>
      {!floorLike && (
        <mesh raycast={() => null}>
          <sphereGeometry args={[radius, 24, 24]} />
          <meshStandardMaterial
            color={meta.color}
            transparent
            opacity={0.12}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {floorLike && (
        <group rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
          <mesh raycast={() => null}>
            <circleGeometry args={[radius, 48]} />
            <meshBasicMaterial color={meta.color} transparent opacity={0.2} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh raycast={() => null}>
            <ringGeometry args={[radius * 0.97, radius, 48]} />
            <meshBasicMaterial color={meta.color} transparent opacity={0.7} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}
