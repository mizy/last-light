import type { ReactNode } from 'react'
import { useLoader } from '@react-three/fiber'
import { SRGBColorSpace, TextureLoader } from 'three'

export const campAssetManifest = [
  { assetId: 'env.camp.platform.v1', kind: 'environment', source: 'procedural', license: 'original', collision: 'cylinder' },
  { assetId: 'env.camp.tent.v1', kind: 'environment', source: 'procedural', license: 'original', collision: 'box' },
  { assetId: 'env.camp.firepit.v1', kind: 'environment', source: 'procedural', license: 'original', collision: 'cylinder' },
  { assetId: 'env.camp.crate.v1', kind: 'environment', source: 'procedural', license: 'original', collision: 'box' },
  { assetId: 'env.camp.signal-flag.v1', kind: 'narrative', source: 'procedural', license: 'original', collision: 'none' },
  { assetId: 'env.camp.snow-mounds.v1', kind: 'background', source: 'procedural', license: 'original', collision: 'none' },
  { assetId: 'env.camp.pine-silhouettes.v1', kind: 'background', source: 'procedural', license: 'original', collision: 'none' },
] as const

function Mesh({ children, ...props }: { children?: ReactNode; [key: string]: unknown }) {
  return <mesh castShadow receiveShadow {...props}>{children}</mesh>
}

export function CampKit({ joined = false, medicalReady = false }: { joined?: boolean; medicalReady?: boolean }) {
  const [snowColor, snowNormal, snowRoughness, rockColor, rockNormal, rockRoughness] = useLoader(TextureLoader, [
    '/assets/textures/ambientcg/Snow006_Color.jpg',
    '/assets/textures/ambientcg/Snow006_NormalGL.jpg',
    '/assets/textures/ambientcg/Snow006_Roughness.jpg',
    '/assets/textures/ambientcg/Rocks001_Color.jpg',
    '/assets/textures/ambientcg/Rocks001_NormalGL.jpg',
    '/assets/textures/ambientcg/Rocks001_Roughness.jpg',
  ])
  snowColor.colorSpace = SRGBColorSpace
  rockColor.colorSpace = SRGBColorSpace
  return <group name="camp-kit-v1">
    <Mesh position={[0, -0.15, 0]}>
      <cylinderGeometry args={[5, 5, 0.2, 48]} />
      <meshStandardMaterial color="#20382f" roughness={1} />
    </Mesh>
    <Mesh position={[0, 0.02, 0]}>
      <cylinderGeometry args={[4.7, 4.7, 0.08, 48]} />
      <meshStandardMaterial map={snowColor} normalMap={snowNormal} roughnessMap={snowRoughness} roughness={0.95} />
    </Mesh>

    {/* Shelter: a readable low-poly wedge with a dark entrance. */}
    <group name="tent" position={[-0.2, 0, 0.45]} rotation={[0, 0.18, 0]}>
      <Mesh position={[0, 1, 0]}>
        <coneGeometry args={[2.4, 2.8, 4]} />
        <meshStandardMaterial color="#9a5d45" roughness={0.95} />
      </Mesh>
      <Mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[3.2, 0.35, 2]} />
        <meshStandardMaterial color="#6e3b2d" roughness={1} />
      </Mesh>
      <Mesh position={[0, 0.6, -1.05]}>
        <boxGeometry args={[0.8, 0.75, 0.08]} />
        <meshStandardMaterial color="#101b20" roughness={1} />
      </Mesh>
    </group>

    {/* Fire and props are separate named pieces so they can be replaced later. */}
    <group name="firepit" position={[2.25, 0, -0.75]}>
      <Mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.65, 0.75, 0.35, 12]} />
        <meshStandardMaterial color="#55413a" roughness={1} />
      </Mesh>
      <Mesh position={[0, 0.58, 0]}>
        <sphereGeometry args={[0.42, 16, 12]} />
        <meshStandardMaterial color="#f1a54b" emissive="#6c2d0d" emissiveIntensity={0.75} />
      </Mesh>
      <pointLight position={[0, 1, 0]} color="#f6a45f" intensity={2.2} distance={7} />
    </group>

    <group name="crate" position={[2.55, 0.45, 0.4]} rotation={[0, -0.2, 0]}>
      <Mesh>
        <boxGeometry args={[0.85, 0.75, 0.85]} />
        <meshStandardMaterial color="#8a5a39" roughness={1} />
      </Mesh>
      <Mesh position={[0, 0, 0.44]}>
        <boxGeometry args={[0.62, 0.08, 0.03]} />
        <meshStandardMaterial color="#c48a54" roughness={1} />
      </Mesh>
      <Mesh position={[0, 0, -0.44]}>
        <boxGeometry args={[0.62, 0.08, 0.03]} />
        <meshStandardMaterial color="#c48a54" roughness={1} />
      </Mesh>
    </group>

    <group name="signal-flag" position={[3.2, 0, -2.6]} rotation={[0, -0.25, 0]}>
      <Mesh position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.035, 0.045, 2.5, 8]} />
        <meshStandardMaterial color="#4a3d37" roughness={1} />
      </Mesh>
      <Mesh position={[0.35, 2.05, 0]} rotation={[0, 0, -0.04]}>
        <boxGeometry args={[0.7, 0.42, 0.025]} />
        <meshStandardMaterial color={joined ? '#d6a468' : '#ece8dd'} roughness={1} />
      </Mesh>
    </group>

    <group name="white-cloth-visitors" position={[3.55, 0, -1.95]}>
      <group><Mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.16, 0.2, 0.65, 10]} /><meshStandardMaterial color="#5c6870" roughness={1} /></Mesh><Mesh position={[0, 1.2, 0]}><sphereGeometry args={[0.18, 12, 8]} /><meshStandardMaterial color="#d8c2ae" roughness={1} /></Mesh></group>
      <group position={[0.48, 0, 0.18]} rotation={[0, -0.2, 0]}><Mesh position={[0, 0.62, 0]}><cylinderGeometry args={[0.15, 0.19, 0.55, 10]} /><meshStandardMaterial color="#74818a" roughness={1} /></Mesh><Mesh position={[0, 1.03, 0]}><sphereGeometry args={[0.17, 12, 8]} /><meshStandardMaterial color="#d2bba8" roughness={1} /></Mesh></group>
      {medicalReady && <Mesh name="temporary-medical-bed" position={[0.25, 0.28, 0.7]} rotation={[0, -0.2, 0]}><boxGeometry args={[1.2, 0.12, 0.55]} /><meshStandardMaterial color="#e5dfd1" roughness={1} /></Mesh>}
    </group>

    <group name="background-dressing">
      <Mesh position={[-3.8, 0.15, -3.25]} rotation={[0.08, 0.35, -0.05]}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial map={rockColor} normalMap={rockNormal} roughnessMap={rockRoughness} roughness={1} />
      </Mesh>
      <Mesh position={[4.1, 0.12, -3.65]} rotation={[-0.05, -0.2, 0.03]}>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial map={rockColor} normalMap={rockNormal} roughnessMap={rockRoughness} roughness={1} />
      </Mesh>
      <group name="pine-silhouettes" position={[-3.9, 0, -4.2]}>
        <Mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.12, 0.18, 2.2, 8]} /><meshStandardMaterial color="#3e4d4a" roughness={1} /></Mesh>
        <Mesh position={[0, 2.35, 0]}><coneGeometry args={[0.8, 1.6, 8]} /><meshStandardMaterial color="#344a45" roughness={1} /></Mesh>
        <Mesh position={[0, 1.85, 0]}><coneGeometry args={[1.05, 1.65, 8]} /><meshStandardMaterial color="#2d403d" roughness={1} /></Mesh>
      </group>
      <group name="pine-silhouettes-2" position={[4.05, 0, -4.55]} rotation={[0, 0.3, 0]}>
        <Mesh position={[0, 1.45, 0]}><cylinderGeometry args={[0.1, 0.16, 2, 8]} /><meshStandardMaterial color="#3e4d4a" roughness={1} /></Mesh>
        <Mesh position={[0, 2.25, 0]}><coneGeometry args={[0.9, 1.7, 8]} /><meshStandardMaterial color="#344a45" roughness={1} /></Mesh>
        <Mesh position={[0, 1.75, 0]}><coneGeometry args={[1.15, 1.75, 8]} /><meshStandardMaterial color="#2d403d" roughness={1} /></Mesh>
      </group>
    </group>
  </group>
}
