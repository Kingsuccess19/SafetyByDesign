import React, { useState, useRef } from 'react';
import { Image as ImageIcon, Loader, AlertTriangle, Edit, Wand2, Upload } from 'lucide-react';
import { getAiClient, fileToPart } from '../services/geminiService';

type Mode = 'generate' | 'edit';
type AspectRatio = "1:1" | "2:3" | "3:2" | "3:4" | "4:3" | "9:16" | "16:9" | "21:9";
type ImageSize = "1K" | "2K" | "4K";

const ImageGenerator: React.FC = () => {
  const [mode, setMode] = useState<Mode>('generate');
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [imageData, setImageData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Settings
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("1:1");
  const [size, setSize] = useState<ImageSize>("1K");
  
  // Editing
  const [refImage, setRefImage] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    if (mode === 'edit' && !refImage) return;

    setGenerating(true);
    setError(null);
    setImageData(null);

    try {
      const ai = await getAiClient(true); // Prefer paid key for 3.0 Pro / Editing features
      
      let modelName = '';
      let contents: any = {};
      let config: any = {};

      if (mode === 'generate') {
          modelName = 'gemini-3-pro-image-preview';
          contents = { parts: [{ text: prompt }] };
          config = {
              imageConfig: {
                  imageSize: size,
                  aspectRatio: aspectRatio
              }
          };
      } else {
          // Editing Mode: "Nano banana powered app" (Flash Image)
          // User wants to edit an image with text prompt.
          modelName = 'gemini-2.5-flash-image';
          const imagePart = await fileToPart(refImage!);
          contents = {
              parts: [
                  imagePart,
                  { text: prompt }
              ]
          };
          // Flash Image doesn't support imageConfig like Pro does for editing necessarily, 
          // but it follows instruction.
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: contents,
        config: config
      });

      let foundImage = false;
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            setImageData(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
            foundImage = true;
            break;
          }
        }
      }
      
      if (!foundImage) {
          setError("The model declined to generate an image for safety reasons or returned only text.");
      }

    } catch (err: any) {
      console.error(err);
      if (err.message && err.message.includes("API key")) {
        setError("API Key Error. Please select a valid paid project key.");
      } else {
        setError(`Failed to ${mode} image. ${err.message}`);
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-slate-800/90 backdrop-blur rounded-2xl p-8 border border-slate-700 shadow-xl">
        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-slate-700 pb-4">
            <button 
                onClick={() => setMode('generate')}
                className={`flex items-center gap-2 pb-2 text-lg font-bold transition-colors border-b-2 ${mode === 'generate' ? 'text-emerald-500 border-emerald-500' : 'text-slate-400 border-transparent'}`}
            >
                <Wand2 size={20} /> Generate (Pro)
            </button>
            <button 
                onClick={() => setMode('edit')}
                className={`flex items-center gap-2 pb-2 text-lg font-bold transition-colors border-b-2 ${mode === 'edit' ? 'text-emerald-500 border-emerald-500' : 'text-slate-400 border-transparent'}`}
            >
                <Edit size={20} /> Edit (Flash)
            </button>
        </div>

        <div className="space-y-6">
          {/* Edit Mode Image Upload */}
          {mode === 'edit' && (
              <div className="bg-slate-900 p-4 rounded-xl border border-dashed border-slate-600 text-center">
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setRefImage(e.target.files?.[0] || null)}
                  />
                  {refImage ? (
                      <div className="relative inline-block">
                          <img src={URL.createObjectURL(refImage)} alt="Ref" className="h-48 rounded-lg mx-auto" />
                          <button onClick={() => setRefImage(null)} className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full"><AlertTriangle size={12}/></button>
                      </div>
                  ) : (
                      <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer py-8 text-slate-400 hover:text-white transition-colors">
                          <Upload className="mx-auto mb-2" size={32} />
                          <p>Click to upload an image to edit</p>
                      </div>
                  )}
              </div>
          )}

          {/* Prompt */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
                {mode === 'generate' ? 'Description' : 'Editing Instructions'}
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={mode === 'generate' ? "A futuristic city in Kenya..." : "Add a retro filter, remove the background person..."}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none h-24 resize-none"
            />
          </div>
          
          {/* Configuration for Pro Generation */}
          {mode === 'generate' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Aspect Ratio</label>
                      <select 
                        value={aspectRatio}
                        onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                      >
                          {["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"].map(r => (
                              <option key={r} value={r}>{r}</option>
                          ))}
                      </select>
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Size</label>
                      <select 
                        value={size}
                        onChange={(e) => setSize(e.target.value as ImageSize)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                      >
                          {["1K", "2K", "4K"].map(s => (
                              <option key={s} value={s}>{s}</option>
                          ))}
                      </select>
                  </div>
              </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={generating || !prompt || (mode === 'edit' && !refImage)}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-900/20 flex justify-center items-center gap-2"
          >
            {generating ? <><Loader className="animate-spin" /> Processing...</> : <>{mode === 'generate' ? <Wand2 size={18}/> : <Edit size={18}/>} {mode === 'generate' ? 'Generate Image' : 'Edit Image'}</>}
          </button>

          {error && (
            <div className="bg-red-900/30 border border-red-500/50 text-red-200 p-4 rounded-xl flex items-center gap-3">
              <AlertTriangle size={20} />
              {error}
            </div>
          )}

          {imageData && (
            <div className="mt-8 bg-slate-900 p-2 rounded-2xl border border-slate-700">
              <img src={imageData} alt="Generated" className="w-full h-auto rounded-xl shadow-2xl" />
              <div className="mt-2 text-center text-slate-500 text-xs">Generated by Gemini</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageGenerator;