import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import { Point3D, ShapeType, HandData } from '../types';
import { COLORS, PARTICLE_SIZE } from '../constants';
import { generateSphere, generateHeart, generateSaturn, generateFlower, generateSpiral } from '../utils/shapes';

interface SceneProps {
  currentShape: ShapeType;
  customPoints: Point3D[] | null;
  handData: HandData | null;
}

const Particles: React.FC<SceneProps> = ({ currentShape, customPoints, handData }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 3500; // Total particles
  
  // Dummy object for matrix calculations
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  // Store current positions and velocities
  // We use Float32Array for performance to avoid GC overhead
  const particles = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const target = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    
    // Initialize randomly
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    
    return { pos, target, vel, colors };
  }, []);

  // Update target shape when props change
  useEffect(() => {
    let points: Point3D[] = [];
    
    switch (currentShape) {
      case ShapeType.SPHERE:
        points = generateSphere(count);
        break;
      case ShapeType.HEART:
        points = generateHeart(count);
        break;
      case ShapeType.SATURN:
        points = generateSaturn(count);
        break;
      case ShapeType.FLOWER:
        points = generateFlower(count);
        break;
      case ShapeType.SPIRAL:
        points = generateSpiral(count);
        break;
      case ShapeType.CUSTOM:
        if (customPoints) {
           // Resample or loop custom points if they don't match count
           points = [];
           for(let i=0; i<count; i++) {
             points.push(customPoints[i % customPoints.length]);
           }
        } else {
            points = generateSphere(count); // Fallback
        }
        break;
      default:
        points = generateSphere(count);
    }

    // Fill target array
    for (let i = 0; i < count; i++) {
      const p = points[i % points.length];
      particles.target[i * 3] = p.x;
      particles.target[i * 3 + 1] = p.y;
      particles.target[i * 3 + 2] = p.z;
    }

  }, [currentShape, customPoints, count, particles]);

  // Color update logic
  useEffect(() => {
     const color = new THREE.Color(
        currentShape === ShapeType.CUSTOM ? COLORS.GEMINI :
        handData?.isPinching ? COLORS.ACTIVE : 
        handData?.isFist ? COLORS.SPECIAL : COLORS.DEFAULT
     );
     
     // We can just update material color or instance color
     if (meshRef.current) {
        meshRef.current.material.color.lerp(color, 0.1); // Smooth transition
     }
  }, [currentShape, handData?.isPinching, handData?.isFist]);


  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Interaction Params
    const mouseX = handData ? handData.x * 5 : 0; // Scale to world units roughly
    const mouseY = handData ? handData.y * 5 : 0;
    const isInteracting = !!handData;
    const repulsionStrength = handData?.isFist ? -8.0 : 3.0; // Fist attracts (negative repulsion), Open hand repels
    const interactionRadius = handData?.isFist ? 4.0 : 2.5;

    // Physics Loop
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      // Current pos
      let px = particles.pos[ix];
      let py = particles.pos[iy];
      let pz = particles.pos[iz];

      // Target pos
      const tx = particles.target[ix];
      const ty = particles.target[iy];
      const tz = particles.target[iz];

      // Velocity
      let vx = particles.vel[ix];
      let vy = particles.vel[iy];
      let vz = particles.vel[iz];

      // 1. Seek Target (Spring force)
      const stiffness = 2.5;
      const damping = 0.92;
      
      const dx = tx - px;
      const dy = ty - py;
      const dz = tz - pz;
      
      vx += dx * stiffness * delta;
      vy += dy * stiffness * delta;
      vz += dz * stiffness * delta;

      // 2. Hand Interaction
      if (isInteracting) {
        const hdx = px - mouseX;
        const hdy = py - mouseY;
        // Hand is roughly at z=0 plane or slightly in front
        const hdz = pz - 0; 
        
        const distSq = hdx*hdx + hdy*hdy + hdz*hdz;
        
        if (distSq < interactionRadius * interactionRadius && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / interactionRadius) * repulsionStrength;
          
          // Apply radial force
          vx += (hdx / dist) * force * 50 * delta;
          vy += (hdy / dist) * force * 50 * delta;
          vz += (hdz / dist) * force * 50 * delta;
        }
      }

      // 3. Noise / Wander (make it alive)
      vx += (Math.random() - 0.5) * 0.1 * delta;
      vy += (Math.random() - 0.5) * 0.1 * delta;
      vz += (Math.random() - 0.5) * 0.1 * delta;

      // Apply Velocity
      vx *= damping;
      vy *= damping;
      vz *= damping;

      px += vx * delta;
      py += vy * delta;
      pz += vz * delta;

      // Update State Arrays
      particles.pos[ix] = px;
      particles.pos[iy] = py;
      particles.pos[iz] = pz;
      particles.vel[ix] = vx;
      particles.vel[iy] = vy;
      particles.vel[iz] = vz;

      // Update Matrix
      dummy.position.set(px, py, pz);
      // Scale based on velocity or pinch?
      const scale = PARTICLE_SIZE * (handData?.isPinching ? 1.5 : 1.0);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial 
        color={COLORS.DEFAULT} 
        roughness={0.4} 
        metalness={0.6}
        emissive={COLORS.DEFAULT}
        emissiveIntensity={0.5}
      />
    </instancedMesh>
  );
};

// Scene Wrapper
const Scene: React.FC<SceneProps> = (props) => {
  return (
    <div className="w-full h-screen bg-black relative">
      <Canvas camera={{ position: [0, 0, 12], fov: 60 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="purple" />
        
        <Particles {...props} />
        
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>
      
      {/* Overlay Instructions within 3D space? No, UI is separate. */}
    </div>
  );
};

export default Scene;
