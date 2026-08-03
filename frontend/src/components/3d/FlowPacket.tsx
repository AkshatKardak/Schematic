import { useFrame } from '@react-three/fiber';
import { useRef, useMemo } from 'react';
import { Vector3 } from 'three';

interface FlowPacketProps {
  path: Vector3[];
  progress: number;
  color?: string;
  size?: number;
}

export const FlowPacket = React.memo(({ path, progress, color = 'brass', size = 0.18 }) => {
  const ref = useRef();
  const meshRef = useRef();
  const clock = useRef(0);

  // Create curve once
  const curve = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3();
    curve.fromPoints(path.map(p => new Vector3(p.x, p.y, p.z)));
    return curve;
  }, [path]);

  // Update position and orientation based on progress
  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();
    clock.current = elapsed;
    meshRef.current.position.copy(curve.getPoint(progress));
    meshRef.current.quaternion.copy(curve.getTangent(progress));
  });

  // Calculate position for the mesh
  const position = curve.getPoint(progress);
  const direction = curve.getTangent(progress).clone().normalize();

  // Create geometry and material
  const geometry = new THREE.IcosahedronGeometry(size, 1);
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    metalness: 0.8,
    roughness: 0.3,
  });

  // Create mesh
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.quaternion.copy(direction);
  meshRef.current = mesh;

  // Add point light that follows the packet
  const light = new THREE.PointLight(color, 2, 4);
  light.position.copy(position);
  meshRef.current.add(light);

  // Add to scene
  if (ref.current) {
    meshRef.current.parent = ref.current;
    ref.current.add(mesh);
  }

  // Pulse animation
  const pulse = Math.sin(elapsed * 2) * 0.1 + 1;
  mesh.scale.set(pulse, pulse, pulse);

  return null;
});