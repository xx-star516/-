import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { VisionController } from './components/VisionController';
import { Experience } from './components/Experience';
import { HandData, TreeState } from './types';

export default function App() {
  // Application State
  const [handData, setHandData] = useState<HandData>({ state: 'CLOSED', x: 0.5, y: 0.5 });
  const [treeState, setTreeState] = useState<TreeState>(TreeState.FORMED);

  // Logic to determine tree state based on hand gesture
  useEffect(() => {
    // OPEN hand = Unleash Chaos
    // CLOSED hand = Form Tree
    if (handData.state === 'OPEN') {
        setTreeState(TreeState.CHAOS);
    } else {
        setTreeState(TreeState.FORMED);
    }
  }, [handData.state]);

  const handleVisionUpdate = (data: HandData) => {
    setHandData(data);
  };

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative font-serif">
      
      {/* 3D Canvas */}
      <div className="absolute inset-0 z-0">
        <Canvas
          shadows
          camera={{ position: [0, 4, 20], fov: 45 }}
          gl={{ antialias: false, toneMappingExposure: 1.2 }}
        >
          <Experience treeState={treeState} handData={handData} />
        </Canvas>
      </div>

      {/* Vision Controller (Webcam & Logic) */}
      <VisionController onUpdate={handleVisionUpdate} />

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full p-8 pointer-events-none z-10 flex flex-col items-center">
        <h1 className="text-4xl md:text-6xl text-amber-400 font-bold tracking-widest uppercase drop-shadow-[0_0_10px_rgba(255,215,0,0.8)] border-b-2 border-amber-400 pb-2 mb-4">
          Grand Holiday
        </h1>
        
        <div className="flex gap-8 text-amber-100 text-sm tracking-widest bg-black/50 p-4 rounded-full backdrop-blur-md border border-amber-500/30">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${treeState === TreeState.FORMED ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-gray-500'}`} />
            <span>ORDER</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${treeState === TreeState.CHAOS ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-gray-500'}`} />
            <span>CHAOS</span>
          </div>
        </div>

        <div className="mt-4 text-center text-amber-200/60 text-xs max-w-md">
           <p>GESTURE CONTROL ACTIVE</p>
           <p>Open Hand to UNLEASH • Close Hand to FORM</p>
           <p>Move Hand to Rotate View</p>
        </div>
      </div>
      
      {/* Decorative Borders */}
      <div className="absolute inset-0 pointer-events-none border-[1px] border-amber-500/20 m-4 rounded-xl" />
      <div className="absolute inset-0 pointer-events-none border-[1px] border-amber-500/10 m-6 rounded-xl" />

    </div>
  );
}
