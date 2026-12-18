import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';

/** Placeholder 3D scene (Stage 0): a single box standing in for the house. */
export function Viewer3D() {
  return (
    <Canvas camera={{ position: [6, 5, 8], fov: 50 }} dpr={[1, 2]}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 10, 5]} intensity={1.2} />
      <mesh position={[0, 1.25, 0]}>
        <boxGeometry args={[4, 2.5, 3]} />
        <meshStandardMaterial color="#d97706" />
      </mesh>
      <gridHelper args={[20, 20, '#94a3b8', '#cbd5e1']} />
      <OrbitControls makeDefault />
    </Canvas>
  );
}
