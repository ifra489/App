import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';
import { HandData } from '../types';

interface HandTrackerProps {
  onHandUpdate: (data: HandData | null) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onHandUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>();

  useEffect(() => {
    let active = true;

    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        
        if (!active) return;

        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });

        setLoaded(true);
        startCamera();
      } catch (err) {
        console.error(err);
        setError("Failed to load hand tracking.");
      }
    };

    setupMediaPipe();

    return () => {
      active = false;
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    };
  }, []);

  const startCamera = async () => {
    if (!videoRef.current) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, frameRate: { ideal: 30 } }
      });
      videoRef.current.srcObject = stream;
      videoRef.current.addEventListener('loadeddata', predict);
    } catch (err) {
      setError("Camera access denied.");
    }
  };

  const predict = () => {
    if (!videoRef.current || !handLandmarkerRef.current) return;

    // Only process if video has valid dimensions
    if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
      try {
        const results: HandLandmarkerResult = handLandmarkerRef.current.detectForVideo(
          videoRef.current,
          performance.now()
        );

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0];
          
          // Index finger tip (8) and Thumb tip (4) for pinch detection
          const thumbTip = landmarks[4];
          const indexTip = landmarks[8];
          const wrist = landmarks[0];
          const middleTip = landmarks[12];
          const ringTip = landmarks[16];
          const pinkyTip = landmarks[20];

          // Calculate pinch distance
          const pinchDist = Math.hypot(
            thumbTip.x - indexTip.x,
            thumbTip.y - indexTip.y
          );

          // Calculate fist - Check if fingertips are close to wrist
          const fingerTips = [indexTip, middleTip, ringTip, pinkyTip];
          const avgDistToWrist = fingerTips.reduce((acc, tip) => 
            acc + Math.hypot(tip.x - wrist.x, tip.y - wrist.y), 0
          ) / 4;
          
          // These thresholds need tuning based on coordinate system (0-1)
          const isPinching = pinchDist < 0.05; 
          const isFist = avgDistToWrist < 0.3; // Very roughly folded

          // Center point for interaction (using wrist or average of palm)
          // Map 0..1 to -1..1 for easier 3D mapping later.
          // Note: MediaPipe X is mirrored? Usually not, but webcams are. 
          // We might need to invert X if it feels wrong.
          const x = (landmarks[9].x - 0.5) * 2; // Middle finger MCP as center anchor
          const y = -(landmarks[9].y - 0.5) * 2; // Invert Y because screen Y is down
          
          onHandUpdate({
            x: -x, // Mirror effect for natural feel
            y,
            z: 0, 
            isPinching,
            isFist
          });
        } else {
          onHandUpdate(null);
        }
      } catch (e) {
        // Ignore transient errors
      }
    }
    requestRef.current = requestAnimationFrame(predict);
  };

  return (
    <div className="absolute top-4 right-4 z-50 w-32 h-24 rounded-lg overflow-hidden border-2 border-white/20 shadow-lg bg-black/50">
      {/* Hidden video element for processing */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover opacity-50"
      />
      {!loaded && !error && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-white">
          Loading AI...
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-red-400 p-1 text-center">
          {error}
        </div>
      )}
    </div>
  );
};

export default HandTracker;
