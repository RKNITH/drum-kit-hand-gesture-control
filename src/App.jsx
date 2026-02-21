import React, { useEffect, useRef, useState } from 'react';
import { Hands, HAND_CONNECTIONS } from '@mediapipe/hands';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import * as cam from '@mediapipe/camera_utils';
import { Drum, Zap, Music, Smartphone } from 'lucide-react';

const DRUM_CONFIG = [
  { count: 0, key: 'l', label: 'Kick', sound: '/sounds/kick-bass.mp3', img: '/images/kick.png' },
  { count: 1, key: 'w', label: 'Tom 1', sound: '/sounds/tom-1.mp3', img: '/images/tom1.png' },
  { count: 2, key: 'a', label: 'Tom 2', sound: '/sounds/tom-2.mp3', img: '/images/tom2.png' },
  { count: 3, key: 's', label: 'Tom 3', sound: '/sounds/tom-3.mp3', img: '/images/tom3.png' },
  { count: 4, key: 'd', label: 'Tom 4', sound: '/sounds/tom-4.mp3', img: '/images/tom4.png' },
  { count: 5, key: 'j', label: 'Snare', sound: '/sounds/snare.mp3', img: '/images/snare.png' },
  { count: 6, key: 'k', label: 'Crash', sound: '/sounds/crash.mp3', img: '/images/crash.png' },
];

const App = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [activeKey, setActiveKey] = useState(null);
  const [fingerCount, setFingerCount] = useState(null);
  const [showModal, setShowModal] = useState(true);

  const lastCount = useRef(-1);
  const audioCache = useRef({});

  const initEngine = () => {
    DRUM_CONFIG.forEach(drum => {
      const audio = new Audio(drum.sound);
      audio.preload = "auto";
      audioCache.current[drum.key] = audio;
    });
    setShowModal(false);
  };

  const playSound = (key) => {
    const sound = audioCache.current[key];
    if (sound) {
      setActiveKey(key);
      sound.currentTime = 0;
      sound.play().catch(() => { });
      setTimeout(() => setActiveKey(null), 150);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => playSound(e.key.toLowerCase());
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    hands.onResults((results) => {
      if (!canvasRef.current) return;
      const canvasCtx = canvasRef.current.getContext('2d');
      canvasCtx.save();
      canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

      let totalFingers = 0;

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        results.multiHandLandmarks.forEach((landmarks, index) => {
          // --- FIX: Using imported drawing functions directly ---
          drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#DA0463', lineWidth: 4 });
          drawLandmarks(canvasCtx, landmarks, { color: '#DBEDF3', lineWidth: 1, radius: 3 });

          // Logic for 4 fingers
          const fingerTips = [8, 12, 16, 20];
          const fingerKnuckles = [6, 10, 14, 18];
          fingerTips.forEach((tip, idx) => {
            if (landmarks[tip].y < landmarks[fingerKnuckles[idx]].y) totalFingers++;
          });

          // Thumb logic
          const thumbTip = landmarks[4];
          const thumbBase = landmarks[2];
          const isRightHand = results.multiHandedness[index].label === "Right";
          // Mirroring check: Camera is mirrored, so we adjust thumb logic
          if (isRightHand ? thumbTip.x < thumbBase.x : thumbTip.x > thumbBase.x) totalFingers++;
        });

        setFingerCount(totalFingers);

        if (totalFingers !== lastCount.current) {
          const drum = DRUM_CONFIG.find(d => d.count === totalFingers);
          if (drum) playSound(drum.key);
          lastCount.current = totalFingers;
        }
      } else {
        setFingerCount(null);
        lastCount.current = -1;
      }
      canvasCtx.restore();
    });

    if (videoRef.current) {
      const camera = new cam.Camera(videoRef.current, {
        onFrame: async () => await hands.send({ image: videoRef.current }),
        width: 640,
        height: 480,
      });
      camera.start();
      setIsReady(true);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#283149] text-[#DBEDF3] flex flex-col font-['Arvo'] overflow-hidden">

      <header className="py-4 text-center">
        <h1 className="text-3xl md:text-5xl font-bold uppercase drop-shadow-[2px_0_#DA0463]">
          Finger 🥁 Beats
        </h1>
      </header>

      <main className="flex-1 flex flex-col items-center p-2 md:p-6 gap-6">

        {/* VIEWPORT CARD */}
        <div className="relative w-full max-w-2xl aspect-video rounded-3xl border-8 border-[#404B69] bg-black overflow-hidden shadow-2xl">
          {!isReady && (
            <div className="absolute inset-0 z-50 bg-[#283149] flex flex-col items-center justify-center">
              <Zap className="animate-pulse text-[#DA0463]" size={40} />
              <p className="text-xs mt-2 uppercase tracking-widest">Waking up AI...</p>
            </div>
          )}
          <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover opacity-30 scale-x-[-1]" playsInline />
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full scale-x-[-1] z-10" width={640} height={480} />

          <div className="absolute bottom-4 left-4 bg-[#DA0463] text-white px-4 py-2 rounded-xl text-xs font-black z-20 shadow-lg">
            {fingerCount !== null ? `Fingers: ${fingerCount}` : "Show Hand to Start"}
          </div>
        </div>

        {/* DRUM GRID */}
        <div className="w-full max-w-4xl grid grid-cols-4 md:grid-cols-7 gap-3 px-2">
          {DRUM_CONFIG.map((drum) => (
            <button
              key={drum.key}
              onPointerDown={() => playSound(drum.key)}
              className={`
                flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all duration-75
                ${activeKey === drum.key ? 'bg-[#DA0463] border-white scale-90' : 'bg-[#404B69]/50 border-transparent'}
              `}
            >
              <img src={drum.img} alt={drum.label} className="w-12 h-12 md:w-20 md:h-20 object-contain mb-2 pointer-events-none" />
              <div className="text-sm md:text-2xl font-black text-white">{drum.key.toUpperCase()}</div>
              <div className="text-[9px] uppercase opacity-50 font-sans">{drum.count} Fingers</div>
            </button>
          ))}
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 z-[100] bg-[#283149] flex items-center justify-center p-6 text-center backdrop-blur-md">
          <div className="max-w-md w-full bg-[#404B69]/40 p-10 rounded-[40px] border border-white/10 shadow-2xl">
            <Music className="mx-auto mb-6 text-[#DA0463]" size={60} />
            <h2 className="text-3xl font-bold mb-4 italic">No Touching Needed</h2>
            <p className="text-slate-400 text-sm mb-10 leading-relaxed font-sans">
              Hold up your hand. The drum triggers instantly based on the <b>number of fingers</b> you show.
              <br /><br />
              <b>0 (Fist)</b> = Kick Bass
            </p>
            <button
              onClick={initEngine}
              className="w-full py-5 bg-[#DA0463] text-white font-black text-xl rounded-2xl hover:scale-105 transition-all shadow-xl"
            >
              LET'S PLAY
            </button>
          </div>
        </div>
      )}

      <footer className="p-4 text-center">
        <p className="text-[10px] uppercase tracking-widest opacity-30 flex items-center justify-center gap-2">
          <Smartphone size={14} /> Responsive AI Drum Engine
        </p>
      </footer>
    </div>
  );
};

export default App;