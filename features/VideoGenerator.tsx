import React, { useState, useRef } from 'react';
import { Video, Loader, Download, Info, Image as ImageIcon, X } from 'lucide-react';
import { getAiClient, fileToPart } from '../services/geminiService';

const VideoGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  
  // Image to Video
  const [startImage, setStartImage] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const generateVideo = async () => {
    // Prompt is optional if image provided, but usually good to have both or one.
    if (!prompt && !startImage) return;
    
    setGenerating(true);
    setVideoUri(null);
    setStatus('Initializing Veo model...');

    try {
      const ai = await getAiClient(true);
      
      setStatus('Submitting generation request...');
      
      let requestArgs: any = {
        model: 'veo-3.1-fast-generate-preview',
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: aspectRatio
        }
      };

      if (prompt) requestArgs.prompt = prompt;
      
      if (startImage) {
          const part = await fileToPart(startImage);
          // Veo expects 'image' property, not contents/parts structure for input image
          requestArgs.image = {
              imageBytes: part.inlineData.data,
              mimeType: part.inlineData.mimeType
          };
      } else {
          // Text only requires prompt
          if (!prompt) throw new Error("Text prompt required if no image provided.");
      }

      let operation = await ai.models.generateVideos(requestArgs);

      setStatus('Veo is dreaming... this may take a minute or two.');
      
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000)); 
        operation = await ai.operations.getVideosOperation({operation: operation});
        setStatus('Still processing... almost there.');
      }

      const uri = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (uri) {
          setVideoUri(`${uri}&key=${process.env.API_KEY}`);
          setStatus('Complete!');
      } else {
          setStatus('Failed: No video returned.');
      }

    } catch (error: any) {
      console.error(error);
      setStatus(`Error: ${error.message || "Generation failed"}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-slate-800/90 backdrop-blur rounded-2xl p-8 border border-slate-700 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl"></div>

        <div className="flex items-center gap-3 mb-6 relative z-10">
          <div className="p-3 bg-emerald-900/30 rounded-lg">
            <Video className="text-emerald-500" size={24} />
          </div>
          <div>
             <h2 className="text-2xl font-bold text-white">Veo Video Creator</h2>
             <p className="text-slate-400 text-sm">Text-to-Video & Image-to-Video Generation</p>
          </div>
        </div>

        <div className="space-y-6 relative z-10">
          {/* Input Config */}
          <div className="flex flex-col md:flex-row gap-4">
             <div className="flex-1">
                 <label className="block text-sm font-medium text-slate-300 mb-2">Aspect Ratio</label>
                 <div className="flex gap-4">
                     <button 
                       onClick={() => setAspectRatio('16:9')}
                       className={`flex-1 py-3 rounded-xl border ${aspectRatio === '16:9' ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                     >
                        16:9 (Landscape)
                     </button>
                     <button 
                       onClick={() => setAspectRatio('9:16')}
                       className={`flex-1 py-3 rounded-xl border ${aspectRatio === '9:16' ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                     >
                        9:16 (Portrait)
                     </button>
                 </div>
             </div>
          </div>

          {/* Image Input */}
          <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Starting Image (Optional)</label>
              <input 
                 type="file" 
                 ref={fileInputRef}
                 accept="image/*"
                 className="hidden"
                 onChange={(e) => setStartImage(e.target.files?.[0] || null)}
              />
              {startImage ? (
                 <div className="relative w-full h-32 bg-slate-900 rounded-xl border border-slate-700 flex items-center justify-center overflow-hidden group">
                     <img src={URL.createObjectURL(startImage)} alt="Start" className="h-full object-contain" />
                     <button 
                        onClick={() => setStartImage(null)}
                        className="absolute top-2 right-2 bg-red-600 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-white"
                     >
                         <X size={14} />
                     </button>
                 </div>
              ) : (
                 <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-20 bg-slate-900 border border-dashed border-slate-700 rounded-xl flex items-center justify-center gap-2 text-slate-400 hover:text-white hover:border-emerald-500 transition-all"
                 >
                    <ImageIcon size={20} /> Upload a reference image to animate
                 </button>
              )}
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the video (e.g., 'A cyberpunk drone flying through a neon Lagos street at night')..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none h-24 resize-none"
          />

          <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-3 flex gap-2 items-start text-xs text-blue-200">
            <Info className="text-blue-400 shrink-0 mt-0.5" size={14} />
            Requires Paid Project API Key selection.
          </div>

          <button
            onClick={generateVideo}
            disabled={generating || (!prompt && !startImage)}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-900/20 flex justify-center items-center gap-2"
          >
            {generating ? <Loader className="animate-spin" /> : <Video />}
            {generating ? 'Veo is Generating...' : 'Generate with Veo'}
          </button>

          {status && (
            <div className={`text-center text-sm font-medium ${status.includes('Error') ? 'text-red-400' : 'text-emerald-400'}`}>
              {status}
            </div>
          )}

          {videoUri && (
            <div className="mt-8">
                <video controls className="w-full rounded-xl border border-slate-700 shadow-2xl" src={videoUri}>
                    Your browser does not support the video tag.
                </video>
                <div className="mt-4 flex justify-center">
                    <a href={videoUri} download="generated_video.mp4" className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300">
                        <Download size={16} /> Download Video
                    </a>
                </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoGenerator;