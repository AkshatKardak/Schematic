/**
 * Iconic low-poly 3D geometries for all 11 story actor kinds.
 * Shared across Editor (CanvasViewport) and Public Viewer (GraphFlow3DScene)
 * so every node reads immediately at a glance instead of uniform plain cubes.
 */
import React, { useMemo } from 'react'
import * as THREE from 'three'
import type { ActorKind } from '../../lib/storyMotion'

interface ActorSculptureProps {
  kind: ActorKind
  color: string
  accentColor?: string
  emissiveIntensity?: number
  wireframeOpacity?: number
  coreMatRef?: React.Ref<THREE.MeshStandardMaterial>
  cageRef?: React.Ref<THREE.Group>
}

// Reusable cached geometries so nodes share GPU buffer objects without per-frame allocation
const GEOMETRY_CACHE = new Map<string, THREE.BufferGeometry>()

function cachedGeo(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = GEOMETRY_CACHE.get(key)
  if (!g) {
    g = factory()
    GEOMETRY_CACHE.set(key, g)
  }
  return g
}

export const ActorSculpture: React.FC<ActorSculptureProps> = ({
  kind,
  color,
  accentColor = '#C9D6E3',
  emissiveIntensity = 0.7,
  wireframeOpacity = 0.5,
  coreMatRef,
  cageRef,
}) => {
  const geos = useMemo(() => {
    return {
      // Base halo pedestal ring shared gently
      pedestal: cachedGeo('pedestal', () => new THREE.CylinderGeometry(0.46, 0.52, 0.06, 16)),
      // Person
      personBody: cachedGeo('personBody', () => new THREE.CylinderGeometry(0.16, 0.28, 0.52, 12)),
      personHead: cachedGeo('personHead', () => new THREE.SphereGeometry(0.18, 14, 12)),
      // Phone
      phoneSlate: cachedGeo('phoneSlate', () => new THREE.BoxGeometry(0.42, 0.74, 0.09)),
      phoneScreen: cachedGeo('phoneScreen', () => new THREE.BoxGeometry(0.34, 0.54, 0.11)),
      // Website / Portal
      webFrame: cachedGeo('webFrame', () => new THREE.BoxGeometry(0.76, 0.52, 0.08)),
      webHeader: cachedGeo('webHeader', () => new THREE.BoxGeometry(0.70, 0.1, 0.11)),
      webStand: cachedGeo('webStand', () => new THREE.CylinderGeometry(0.08, 0.2, 0.18, 10)),
      // Shop / Storefront
      shopBase: cachedGeo('shopBase', () => new THREE.BoxGeometry(0.64, 0.42, 0.52)),
      shopRoof: cachedGeo('shopRoof', () => new THREE.ConeGeometry(0.54, 0.34, 4)),
      shopDoor: cachedGeo('shopDoor', () => new THREE.BoxGeometry(0.18, 0.24, 0.56)),
      // Brain / Matcher
      brainCore: cachedGeo('brainCore', () => new THREE.IcosahedronGeometry(0.32, 1)),
      brainRing: cachedGeo('brainRing', () => new THREE.TorusGeometry(0.46, 0.025, 8, 24)),
      // Vault / Record Book
      vaultBody: cachedGeo('vaultBody', () => new THREE.CylinderGeometry(0.38, 0.4, 0.58, 6)),
      vaultBand: cachedGeo('vaultBand', () => new THREE.TorusGeometry(0.39, 0.035, 8, 24)),
      vaultLock: cachedGeo('vaultLock', () => new THREE.OctahedronGeometry(0.14, 0)),
      // Payment / Card & Coin
      payCard: cachedGeo('payCard', () => new THREE.BoxGeometry(0.66, 0.42, 0.1)),
      payStripe: cachedGeo('payStripe', () => new THREE.BoxGeometry(0.64, 0.09, 0.12)),
      payCoin: cachedGeo('payCoin', () => new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16)),
      // Message / Alert Bell
      msgBody: cachedGeo('msgBody', () => new THREE.BoxGeometry(0.64, 0.42, 0.2)),
      msgFlap: cachedGeo('msgFlap', () => new THREE.ConeGeometry(0.32, 0.28, 3)),
      msgDot: cachedGeo('msgDot', () => new THREE.SphereGeometry(0.1, 10, 10)),
      // Delivery / Van
      vanCargo: cachedGeo('vanCargo', () => new THREE.BoxGeometry(0.52, 0.36, 0.38)),
      vanCab: cachedGeo('vanCab', () => new THREE.BoxGeometry(0.24, 0.26, 0.34)),
      vanWheel: cachedGeo('vanWheel', () => new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12)),
      // Team
      teamCenter: cachedGeo('teamCenter', () => new THREE.CylinderGeometry(0.11, 0.18, 0.42, 10)),
      teamSide: cachedGeo('teamSide', () => new THREE.CylinderGeometry(0.09, 0.14, 0.34, 10)),
      teamHead: cachedGeo('teamHead', () => new THREE.SphereGeometry(0.11, 10, 10)),
      // Clock / Timer
      clockDial: cachedGeo('clockDial', () => new THREE.CylinderGeometry(0.38, 0.38, 0.14, 20)),
      clockRim: cachedGeo('clockRim', () => new THREE.TorusGeometry(0.39, 0.04, 10, 24)),
      clockHand: cachedGeo('clockHand', () => new THREE.BoxGeometry(0.05, 0.24, 0.18)),
    }
  }, [])

  return (
    <group>
      {/* Subtle grounded dais ring */}
      <mesh geometry={geos.pedestal} position={[0, -0.35, 0]}>
        <meshBasicMaterial color={color} transparent opacity={Math.min(0.45, wireframeOpacity)} />
      </mesh>

      {kind === 'person' && (
        <group>
          <mesh geometry={geos.personBody} position={[0, -0.04, 0]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity}
              roughness={0.35}
              metalness={0.5}
            />
          </mesh>
          <mesh geometry={geos.personHead} position={[0, 0.36, 0]}>
            <meshStandardMaterial
              color={accentColor}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.6}
              roughness={0.25}
              metalness={0.4}
            />
          </mesh>
        </group>
      )}

      {kind === 'phone' && (
        <group>
          <mesh geometry={geos.phoneSlate} rotation={[0, 0.2, 0]}>
            <meshStandardMaterial
              color="#1A2C42"
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.25}
              roughness={0.3}
              metalness={0.75}
            />
          </mesh>
          <mesh geometry={geos.phoneScreen} rotation={[0, 0.2, 0]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity}
              roughness={0.18}
              metalness={0.3}
            />
          </mesh>
        </group>
      )}

      {kind === 'website' && (
        <group>
          <mesh geometry={geos.webFrame} position={[0, 0.08, 0]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.85}
              roughness={0.25}
              metalness={0.6}
            />
          </mesh>
          <mesh geometry={geos.webHeader} position={[0, 0.28, 0.02]}>
            <meshBasicMaterial color={accentColor} transparent opacity={0.85} />
          </mesh>
          <mesh geometry={geos.webStand} position={[0, -0.22, 0]}>
            <meshStandardMaterial color="#475E75" roughness={0.5} metalness={0.7} />
          </mesh>
        </group>
      )}

      {kind === 'shop' && (
        <group>
          <mesh geometry={geos.shopBase} position={[0, -0.06, 0]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.8}
              roughness={0.4}
              metalness={0.4}
            />
          </mesh>
          <mesh geometry={geos.shopRoof} position={[0, 0.30, 0]} rotation={[0, Math.PI / 4, 0]}>
            <meshStandardMaterial
              color={accentColor}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.4}
              roughness={0.35}
              metalness={0.3}
            />
          </mesh>
          <mesh geometry={geos.shopDoor} position={[0, -0.14, 0]}>
            <meshBasicMaterial color="#0A192B" />
          </mesh>
        </group>
      )}

      {kind === 'brain' && (
        <group>
          <mesh geometry={geos.brainCore}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity}
              roughness={0.2}
              metalness={0.75}
            />
          </mesh>
          <group ref={cageRef}>
            <mesh geometry={geos.brainRing} rotation={[Math.PI / 3, 0.3, 0]}>
              <meshBasicMaterial color={accentColor} transparent opacity={wireframeOpacity} />
            </mesh>
            <mesh geometry={geos.brainRing} rotation={[-Math.PI / 4, 0.8, 0.4]}>
              <meshBasicMaterial color={color} transparent opacity={wireframeOpacity} />
            </mesh>
          </group>
        </group>
      )}

      {kind === 'vault' && (
        <group>
          <mesh geometry={geos.vaultBody}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.75}
              roughness={0.3}
              metalness={0.85}
            />
          </mesh>
          <mesh geometry={geos.vaultBand} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
            <meshBasicMaterial color={accentColor} transparent opacity={0.85} />
          </mesh>
          <mesh geometry={geos.vaultLock} position={[0, 0.04, 0.39]}>
            <meshStandardMaterial color="#E5A93C" emissive="#E5A93C" emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      )}

      {kind === 'payment' && (
        <group>
          <mesh geometry={geos.payCard} rotation={[-0.18, 0.25, 0.05]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.9}
              roughness={0.22}
              metalness={0.7}
            />
          </mesh>
          <mesh geometry={geos.payStripe} position={[0, 0.09, 0]} rotation={[-0.18, 0.25, 0.05]}>
            <meshBasicMaterial color="#0A192B" />
          </mesh>
          <mesh geometry={geos.payCoin} position={[0.26, 0.22, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color="#F2C14E" emissive="#F2C14E" emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      )}

      {kind === 'message' && (
        <group>
          <mesh geometry={geos.msgBody}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.85}
              roughness={0.28}
              metalness={0.5}
            />
          </mesh>
          <mesh geometry={geos.msgFlap} position={[0, 0.14, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color={accentColor} roughness={0.3} />
          </mesh>
          <mesh geometry={geos.msgDot} position={[0.28, 0.24, 0.08]}>
            <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={emissiveIntensity * 1.2} />
          </mesh>
        </group>
      )}

      {kind === 'delivery' && (
        <group>
          <mesh geometry={geos.vanCargo} position={[-0.1, 0.02, 0]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.85}
              roughness={0.32}
              metalness={0.55}
            />
          </mesh>
          <mesh geometry={geos.vanCab} position={[0.26, -0.03, 0]}>
            <meshStandardMaterial color={accentColor} emissive={color} emissiveIntensity={0.3} roughness={0.3} />
          </mesh>
          <mesh geometry={geos.vanWheel} position={[-0.18, -0.2, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial color="#0A192B" />
          </mesh>
          <mesh geometry={geos.vanWheel} position={[0.22, -0.2, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial color="#0A192B" />
          </mesh>
        </group>
      )}

      {kind === 'team' && (
        <group>
          <mesh geometry={geos.teamCenter} position={[0, -0.05, 0]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity}
              roughness={0.3}
              metalness={0.5}
            />
          </mesh>
          <mesh geometry={geos.teamHead} position={[0, 0.26, 0]}>
            <meshStandardMaterial color={accentColor} emissive={color} emissiveIntensity={0.45} />
          </mesh>
          <mesh geometry={geos.teamSide} position={[-0.26, -0.1, 0.06]}>
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissiveIntensity * 0.6} />
          </mesh>
          <mesh geometry={geos.teamHead} position={[-0.26, 0.15, 0.06]}>
            <meshStandardMaterial color={accentColor} />
          </mesh>
          <mesh geometry={geos.teamSide} position={[0.26, -0.1, 0.06]}>
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissiveIntensity * 0.6} />
          </mesh>
          <mesh geometry={geos.teamHead} position={[0.26, 0.15, 0.06]}>
            <meshStandardMaterial color={accentColor} />
          </mesh>
        </group>
      )}

      {kind === 'clock' && (
        <group>
          <mesh geometry={geos.clockDial} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 0.75}
              roughness={0.25}
              metalness={0.7}
            />
          </mesh>
          <mesh geometry={geos.clockRim}>
            <meshBasicMaterial color={accentColor} transparent opacity={0.9} />
          </mesh>
          <mesh geometry={geos.clockHand} position={[0, 0.1, 0.03]}>
            <meshBasicMaterial color="#0A192B" />
          </mesh>
        </group>
      )}
    </group>
  )
}
