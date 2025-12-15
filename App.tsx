import React, { useState, useCallback } from 'react';
import Scene from './components/Scene';
import HandTracker from './components/HandTracker';
import { generateShapeWithGemini } from './services/geminiService';
import { ShapeType, HandData, Point3D } from './types';
import { Sparkles, Brain, Hand, Search, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [currentShape, setCurrentShape] = useState<ShapeType>(ShapeType.SPHERE);
  const [customPoints, setCustomPoints] = useState<Point3D[] | null>(null);
  const [handData, setHandData] = useState<HandData | null>(null);
  
  // Gemini State
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);

  const handleHandUpdate = useCallback((data: HandData | null) => {
    setHandData(data);
  }, []);

  const handleGeminiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGeminiError(null);
    try {
      // 3500 points to match particle count approx
      const points = await generateShapeWithGemini(prompt, 3500); 
      setCustomPoints(points);
      setCurrentShape(ShapeType.CUSTOM);
    } catch (err) {
      setGeminiError("Failed to generate shape. Try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black text-white">
      {/* Background 3D Scene */}
      <Scene 
        currentShape={currentShape} 
        customPoints={customPoints} 
        handData={handData} 
      />

      {/* Hand Tracker (Top Right) */}
      <HandTracker onHandUpdate={handleHandUpdate} />

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex flex-col justify-between p-6">
        
        {/* Header */}
        <div className="flex justify-between items-start pointer-events-auto">
          <div>
            <h1 className="text-3xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
              Gemini Kinetic
            </h1>
            <p className="text-sm text-gray-400 max-w-xs mt-1">
              Interactive particle system. Use your hand to disrupt the field. 
              Pinch to intensity. Fist to attract.
            </p>
          </div>
        </div>

        {/* Hand Status Indicator */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
           {handData ? (
             <>
               <span className={`w-2 h-2 rounded-full ${handData.isFist ? 'bg-amber-500' : handData.isPinching ? 'bg-pink-500' : 'bg-green-500'} animate-pulse`} />
               <span className="text-xs font-mono uppercase">
                 {handData.isFist ? 'Gravity Well' : handData.isPinching ? 'High Energy' : 'Hand Detected'}
               </span>
             </>
           ) : (
             <>
               <span className="w-2 h-2 rounded-full bg-red-500" />
               <span className="text-xs font-mono uppercase text-gray-400">No Hand Detected</span>
             </>
           )}
        </div>

        {/* Bottom Controls */}
        <div className="flex flex-col md:flex-row gap-6 items-end pointer-events-auto">
          
          {/* Preset Buttons */}
          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 max-w-full no-scrollbar">
            {[
              { id: ShapeType.SPHERE, label: 'Sphere', icon: Sparkles },
              { id: ShapeType.HEART, label: 'Heart', icon: Sparkles },
              { id: ShapeType.SATURN, label: 'Saturn', icon: Sparkles },
              { id: ShapeType.FLOWER, label: 'Flower', icon: Sparkles },
              { id: ShapeType.SPIRAL, label: 'Spiral', icon: Sparkles },
            ].map((shape) => (
              <button
                key={shape.id}
                onClick={() => setCurrentShape(shape.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  currentShape === shape.id 
                    ? 'bg-white text-black shadow-lg shadow-indigo-500/20' 
                    : 'bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm'
                }`}
              >
                {shape.label}
              </button>
            ))}
          </div>

          {/* Gemini AI Generator */}
          <div className="w-full md:w-96 bg-black/60 backdrop-blur-lg border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3 text-sm text-indigo-300">
              <Brain className="w-4 h-4" />
              <span className="font-semibold">AI Shape Generator</span>
            </div>
            
            <form onSubmit={handleGeminiGenerate} className="flex gap-2">
              <input 
                type="text" 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. A dna double helix..."
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors text-white placeholder-gray-500"
              />
              <button 
                type="submit" 
                disabled={isGenerating || !prompt}
                className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors flex items-center justify-center min-w-[40px]"
              >
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
            </form>
            {geminiError && <p className="text-xs text-red-400 mt-2">{geminiError}</p>}
          </div>

        </div>
      </div>
    </div>
  );
};

export default App;
