import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { CONFIG, COLORS } from '../constants';
import { TreeState } from '../types';

// --- Custom Shaders ---

const FOLIAGE_VERTEX_SHADER = `
  uniform float uProgress;
  uniform float uTime;
  attribute vec3 aTargetPos;
  attribute vec3 aChaosPos;
  attribute float aSize;
  
  varying vec3 vColor;
  
  void main() {
    // Cubic ease out for smoother transition
    float p = 1.0 - pow(1.0 - uProgress, 3.0);
    
    vec3 pos = mix(aChaosPos, aTargetPos, p);
    
    // Add some wind/breathing movement when formed
    if (uProgress > 0.8) {
       pos.x += sin(uTime * 2.0 + pos.y) * 0.05;
       pos.z += cos(uTime * 1.5 + pos.y) * 0.05;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Size attenuation
    gl_PointSize = aSize * (300.0 / -mvPosition.z);
    
    // Color gradient based on height
    float heightFactor = (pos.y + 2.0) / 14.0;
    vColor = mix(vec3(0.0, 0.1, 0.05), vec3(0.0, 0.4, 0.15), heightFactor);
  }
`;

const FOLIAGE_FRAGMENT_SHADER = `
  varying vec3 vColor;
  
  void main() {
    // Circular particle
    vec2 center = gl_PointCoord - 0.5;
    float dist = length(center);
    if (dist > 0.5) discard;
    
    // Glitter effect
    float shine = 1.0 - dist * 2.0;
    shine = pow(shine, 3.0);
    
    gl_FragColor = vec4(vColor + vec3(shine * 0.5), 1.0);
  }
`;

// --- Logic Helpers ---

// Generate random point in sphere
const randomSpherePoint = (radius: number) => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()) * radius;
  const sinPhi = Math.sin(phi);
  return new THREE.Vector3(
    r * sinPhi * Math.cos(theta),
    r * sinPhi * Math.sin(theta),
    r * Math.cos(phi)
  );
};

// Generate point on cone (Tree shape)
const treePoint = (h: number, maxH: number, maxR: number, angleOffset: number = 0) => {
  // Normalized height 0 (bottom) to 1 (top)
  const y = (Math.random() * maxH); 
  // Radius decreases as y increases
  const r = maxR * (1 - y / maxH);
  const theta = Math.random() * Math.PI * 2 + angleOffset;
  
  // Add some thickness to the tree shell
  const rRandom = r * Math.sqrt(Math.random()); 
  
  return new THREE.Vector3(
    rRandom * Math.cos(theta),
    y - maxH / 2, // Center y
    rRandom * Math.sin(theta)
  );
};

interface ChristmasTreeProps {
  state: TreeState;
}

export const ChristmasTree: React.FC<ChristmasTreeProps> = ({ state }) => {
  // Refs
  const pointsRef = useRef<THREE.Points>(null);
  const giftsRef = useRef<THREE.InstancedMesh>(null);
  const ballsRef = useRef<THREE.InstancedMesh>(null);
  const polaroidsRef = useRef<THREE.InstancedMesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  // Animation State
  // We track current progress (0 = Chaos, 1 = Formed)
  const progressRef = useRef(0);
  
  // --- Geometry Generation (Memoized) ---
  
  const foliageData = useMemo(() => {
    const count = CONFIG.foliageCount;
    const positions = new Float32Array(count * 3); // Current positions (not used by shader, but needed for geo)
    const targetPos = new Float32Array(count * 3);
    const chaosPos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Chaos
      const chaos = randomSpherePoint(15);
      chaosPos[i * 3] = chaos.x;
      chaosPos[i * 3 + 1] = chaos.y;
      chaosPos[i * 3 + 2] = chaos.z;

      // Target (Tree)
      const tree = treePoint(CONFIG.height, CONFIG.height, CONFIG.radius);
      targetPos[i * 3] = tree.x;
      targetPos[i * 3 + 1] = tree.y;
      targetPos[i * 3 + 2] = tree.z;

      // Init current
      positions[i * 3] = chaos.x;
      positions[i * 3 + 1] = chaos.y;
      positions[i * 3 + 2] = chaos.z;

      sizes[i] = Math.random() * 0.2 + 0.05;
    }

    return { positions, targetPos, chaosPos, sizes };
  }, []);

  const ornamentData = useMemo(() => {
    // Generate data for Ornaments (Balls, Gifts, Polaroids)
    // We return simple arrays of Vector3s for targets and chaos
    const generate = (count: number, type: 'ball' | 'gift' | 'polaroid') => {
      const chaos = [];
      const targets = [];
      const colors = [];
      
      for(let i=0; i<count; i++) {
        chaos.push(randomSpherePoint(12));
        
        // Tree placement: Ornaments usually on outer edge
        const y = Math.random() * CONFIG.height;
        const maxRAtY = CONFIG.radius * (1 - y / CONFIG.height);
        // Push to outer edge for ornaments
        const r = type === 'gift' ? Math.random() * 2 + 1 : maxRAtY * (0.8 + Math.random() * 0.3); 
        const theta = Math.random() * Math.PI * 2;
        
        let targetY = y - CONFIG.height / 2;
        // Gifts at bottom
        if (type === 'gift') {
           targetY = -CONFIG.height / 2 + Math.random() * 1.5;
        }

        targets.push(new THREE.Vector3(
          r * Math.cos(theta),
          targetY,
          r * Math.sin(theta)
        ));

        // Assign colors based on type
        if (type === 'ball') {
           const palette = [COLORS.GOLD, COLORS.RED, COLORS.SILVER];
           colors.push(new THREE.Color(palette[Math.floor(Math.random() * palette.length)]));
        } else if (type === 'gift') {
           const palette = [COLORS.GOLD, COLORS.RED, '#002211'];
           colors.push(new THREE.Color(palette[Math.floor(Math.random() * palette.length)]));
        } else {
           colors.push(new THREE.Color('#FFF')); // Polaroids frame
        }
      }
      return { chaos, targets, colors };
    };

    return {
      balls: generate(CONFIG.ornamentCount, 'ball'),
      gifts: generate(50, 'gift'),
      polaroids: generate(CONFIG.polaroidCount, 'polaroid')
    };
  }, []);

  // --- Frame Loop ---

  useFrame((rootState, delta) => {
    const target = state === TreeState.FORMED ? 1 : 0;
    // Lerp progress
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 1.5);

    const p = progressRef.current;
    
    // 1. Update Foliage Uniforms
    if (materialRef.current) {
      materialRef.current.uniforms.uProgress.value = p;
      materialRef.current.uniforms.uTime.value = rootState.clock.elapsedTime;
    }

    // 2. Update Instances (CPU transformation for < 2000 items is fine)
    const updateInstances = (
      ref: React.RefObject<THREE.InstancedMesh>, 
      data: { chaos: THREE.Vector3[], targets: THREE.Vector3[], colors: THREE.Color[] },
      scale: number,
      wobble: boolean
    ) => {
      if (!ref.current) return;
      const dummy = new THREE.Object3D();
      
      for (let i = 0; i < data.chaos.length; i++) {
        // Position
        const pos = new THREE.Vector3().lerpVectors(data.chaos[i], data.targets[i], p);
        
        // Wobble when in chaos
        if (p < 0.5 && wobble) {
          pos.y += Math.sin(rootState.clock.elapsedTime + i) * 0.02;
        }

        dummy.position.copy(pos);
        
        // Rotation
        // In chaos: random rotation. In formed: upright or slight tilt
        const rotChaos = new THREE.Euler(i, i, i);
        const rotTarget = new THREE.Euler(0, Math.random()*Math.PI, 0); // Upright
        
        // Simple manual lerp for rotation (approx)
        dummy.rotation.set(
            THREE.MathUtils.lerp(rotChaos.x, rotTarget.x, p),
            THREE.MathUtils.lerp(rotChaos.y, rotTarget.y, p),
            THREE.MathUtils.lerp(rotChaos.z, rotTarget.z, p)
        );

        dummy.scale.setScalar(scale * (p * 0.5 + 0.5)); // Slightly smaller in chaos
        dummy.updateMatrix();
        ref.current.setMatrixAt(i, dummy.matrix);
        ref.current.setColorAt(i, data.colors[i]);
      }
      ref.current.instanceMatrix.needsUpdate = true;
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    };

    updateInstances(ballsRef, ornamentData.balls, 0.4, true);
    updateInstances(giftsRef, ornamentData.gifts, 1.2, true);
    updateInstances(polaroidsRef, ornamentData.polaroids, 0.8, true);
  });

  return (
    <group>
      {/* FOLIAGE */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={foliageData.positions.length / 3}
            array={foliageData.positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aTargetPos"
            count={foliageData.targetPos.length / 3}
            array={foliageData.targetPos}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aChaosPos"
            count={foliageData.chaosPos.length / 3}
            array={foliageData.chaosPos}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aSize"
            count={foliageData.sizes.length}
            array={foliageData.sizes}
            itemSize={1}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={materialRef}
          vertexShader={FOLIAGE_VERTEX_SHADER}
          fragmentShader={FOLIAGE_FRAGMENT_SHADER}
          uniforms={{
            uProgress: { value: 0 },
            uTime: { value: 0 }
          }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* ORNAMENTS - BALLS */}
      <instancedMesh ref={ballsRef} args={[undefined, undefined, CONFIG.ornamentCount]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
            roughness={0.1} 
            metalness={0.9} 
            envMapIntensity={2}
        />
      </instancedMesh>

      {/* ORNAMENTS - GIFTS */}
      <instancedMesh ref={giftsRef} args={[undefined, undefined, 50]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
            roughness={0.2} 
            metalness={0.6}
        />
      </instancedMesh>

      {/* ORNAMENTS - POLAROIDS */}
      <instancedMesh ref={polaroidsRef} args={[undefined, undefined, CONFIG.polaroidCount]}>
        <planeGeometry args={[1, 1.2]} />
        <meshBasicMaterial side={THREE.DoubleSide}>
           {/* Simulate a polaroid with a texture or simple color logic? 
               Since we can't load ext assets easily, we use a simple white material. 
               In a real app, we'd map a texture atlas of photos. 
           */}
           <color attach="color" args={['#fffff0']} /> 
        </meshBasicMaterial>
      </instancedMesh>
    </group>
  );
};