import React, { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, OrbitControls, Stars, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { ChristmasTree } from './ChristmasTree';
import { TreeState, HandData } from '../types';
import { COLORS } from '../constants';

interface ExperienceProps {
  treeState: TreeState;
  handData: HandData;
}

export const Experience: React.FC<ExperienceProps> = ({ treeState, handData }) => {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();

  // Smooth camera movement based on hand position
  useFrame((state, delta) => {
    if (controlsRef.current) {
      // Map Hand X (0-1) to Azimuth Angle
      // Map Hand Y (0-1) to Polar Angle
      
      const targetAzimuth = (handData.x - 0.5) * Math.PI; // -90 to 90 degrees
      const targetPolar = Math.PI / 3 + (handData.y - 0.5) * 0.5; // Slight tilt up/down

      // Lerp current controls
      // Note: OrbitControls updates the camera, but we can influence the controls target or rotation
      // Directly modifying camera position while Controls are active is tricky.
      // Better to use setAzimuthalAngle if available or just update camera position manually if controls are disabled.
      
      // We will let OrbitControls handle damping, but we "push" the camera towards the hand direction
      
      const r = 20; // Distance
      const targetX = r * Math.sin(targetAzimuth);
      const targetY = 4 + (handData.y - 0.5) * 10;
      const targetZ = r * Math.cos(targetAzimuth);

      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), delta * 2);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <color attach="background" args={['#000500']} />
      
      {/* Lighting for that "Trump Luxury" look */}
      <ambientLight intensity={0.2} color={COLORS.EMERALD} />
      <spotLight 
        position={[10, 20, 10]} 
        angle={0.3} 
        penumbra={0.5} 
        intensity={2} 
        color={COLORS.GOLD} 
        castShadow 
      />
      <pointLight position={[-10, 5, -10]} intensity={1} color={COLORS.RED} />
      
      {/* Environment for reflections (Gold needs to reflect something) */}
      <Environment preset="lobby" background={false} blur={0.6} />
      
      {/* Background Ambience */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <Sparkles count={500} scale={25} size={4} speed={0.4} opacity={0.5} color={COLORS.GOLD} />

      <ChristmasTree state={treeState} />

      {/* Ground Reflection */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, 0]}>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial 
            color="#001100" 
            roughness={0.1} 
            metalness={0.8} 
        />
      </mesh>

      <OrbitControls 
        ref={controlsRef}
        enablePan={false} 
        enableZoom={true} 
        minDistance={10}
        maxDistance={40}
        autoRotate={treeState === TreeState.CHAOS} // Auto rotate when in chaos
        autoRotateSpeed={0.5}
      />

      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.8} 
            mipmapBlur 
            intensity={1.5} 
            radius={0.4}
        />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
        <Noise opacity={0.02} />
      </EffectComposer>
    </>
  );
};
