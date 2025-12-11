import React, { useEffect, useRef, useState, useCallback } from 'react';
import { analyzeGesture } from '../services/geminiService';
import { HandData, TreeState } from '../types';
import { GEMINI_INTERVAL_MS } from '../constants';

interface VisionControllerProps {
  onUpdate: (data: HandData) => void;
}

export const VisionController: React.FC<VisionControllerProps> = ({ onUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 320, height: 240, frameRate: 15 } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setPermissionGranted(true);
        }
      } catch (err) {
        console.error("Error accessing webcam:", err);
      }
    };
    startCamera();
  }, []);

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isProcessing) return;

    setIsProcessing(true);
    
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      if (ctx && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Draw video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to base64 (remove data:image/jpeg;base64, prefix)
        const base64Data = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
        
        const result = await analyzeGesture(base64Data);
        onUpdate(result);
      }
    } catch (e) {
      console.error("Frame processing error", e);
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, onUpdate]);

  useEffect(() => {
    if (!permissionGranted) return;
    const interval = setInterval(captureAndAnalyze, GEMINI_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [permissionGranted, captureAndAnalyze]);

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col items-center gap-2">
      <div className="relative rounded-lg overflow-hidden border-2 border-amber-400 shadow-[0_0_15px_rgba(255,215,0,0.5)]">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="w-32 h-24 object-cover transform scale-x-[-1]" 
        />
        <div className="absolute top-1 right-1">
          <div className={`w-3 h-3 rounded-full ${isProcessing ? 'bg-amber-400 animate-pulse' : 'bg-green-500'}`} />
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>
      <div className="bg-black/80 text-amber-400 text-xs px-2 py-1 rounded border border-amber-900/50 backdrop-blur-sm">
        {permissionGranted ? "Gemini Eye Active" : "Waiting for Camera..."}
      </div>
    </div>
  );
};
