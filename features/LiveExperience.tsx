import React, { useState, useEffect, useRef } from 'react';
import { Activity, Mic, Video as VideoIcon, MicOff, VideoOff, X } from 'lucide-react';
import { getAiClient, decode, decodeAudioData, encode } from '../services/geminiService';
import { LiveServerMessage, Modality, Blob } from '@google/genai';

const LiveExperience: React.FC = () => {
  const [connected, setConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Video Elements
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Audio Contexts
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);
  
  // Processing Refs
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const videoIntervalRef = useRef<number | null>(null);

  const startSession = async () => {
    setError(null);
    try {
      const ai = await getAiClient();
      
      // Setup Audio Contexts
      inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 16000});
      outputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
      
      // Get User Media
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: { width: 640, height: 480 } 
      });
      streamRef.current = stream;

      // Setup Video Preview
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setConnected(true);
            
            // Process Input Audio
            if (inputContextRef.current) {
               const source = inputContextRef.current.createMediaStreamSource(stream);
               const processor = inputContextRef.current.createScriptProcessor(4096, 1, 1);
               
               processor.onaudioprocess = (e) => {
                 if (isMuted) return;
                 const inputData = e.inputBuffer.getChannelData(0);
                 const pcmBlob = createPcmBlob(inputData);
                 sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
               };
               
               source.connect(processor);
               processor.connect(inputContextRef.current.destination);
            }
          },
          onmessage: async (msg: LiveServerMessage) => {
             // Handle Audio Output
             const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
             if (audioData && outputContextRef.current) {
                const ctx = outputContextRef.current;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                
                source.addEventListener('ended', () => sourcesRef.current.delete(source));
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
             }

             // Handle Interruption
             if (msg.serverContent?.interrupted) {
                sourcesRef.current.forEach(s => s.stop());
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
             }
          },
          onclose: () => {
            setConnected(false);
            cleanup();
          },
          onerror: (e) => {
            console.error(e);
            setError("Connection Error. Check console.");
            cleanup();
          }
        },
        config: {
           responseModalities: [Modality.AUDIO],
           speechConfig: {
             voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' }}
           },
           systemInstruction: "You are a helpful assistant in a 'Safety by Design' demo app. Be brief and friendly."
        }
      });
      
      sessionRef.current = sessionPromise;

      // Start Video Interval
      if (isVideoEnabled) {
        startVideoLoop(sessionPromise);
      }

    } catch (err: any) {
      console.error(err);
      setError("Failed to start live session. Ensure permissions are granted.");
      cleanup();
    }
  };

  const createPcmBlob = (data: Float32Array): Blob => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  const startVideoLoop = (sessionPromise: Promise<any>) => {
     if (videoIntervalRef.current) clearInterval(videoIntervalRef.current);
     
     videoIntervalRef.current = window.setInterval(() => {
        if (!videoRef.current || !canvasRef.current || !connected) return;
        
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        
        if (ctx) {
           canvas.width = video.videoWidth;
           canvas.height = video.videoHeight;
           ctx.drawImage(video, 0, 0);
           const base64 = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
           
           sessionPromise.then(session => {
             session.sendRealtimeInput({
                media: { mimeType: 'image/jpeg', data: base64 }
             });
           });
        }
     }, 1000); // 1 FPS for bandwidth safety
  };

  const cleanup = () => {
    setConnected(false);
    if (videoIntervalRef.current) clearInterval(videoIntervalRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (inputContextRef.current) inputContextRef.current.close();
    if (outputContextRef.current) outputContextRef.current.close();
    sourcesRef.current.forEach(s => s.stop());
    sourcesRef.current.clear();
  };

  // Effect to toggle video streaming dynamically
  useEffect(() => {
    if (connected && sessionRef.current && isVideoEnabled) {
        startVideoLoop(sessionRef.current);
    } else if (videoIntervalRef.current) {
        clearInterval(videoIntervalRef.current);
    }
  }, [isVideoEnabled, connected]);

  useEffect(() => {
    return () => cleanup();
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-black relative">
       {/* Video Feed */}
       <div className="flex-1 relative flex justify-center items-center overflow-hidden">
          <video 
             ref={videoRef} 
             muted 
             playsInline 
             className={`h-full w-full object-cover ${!connected ? 'opacity-30' : 'opacity-100'} transition-opacity`}
          />
          {!connected && (
             <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="text-center">
                   <Activity size={64} className="text-emerald-500 mx-auto mb-4 animate-pulse" />
                   <button 
                     onClick={startSession}
                     className="px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full text-xl font-bold shadow-lg shadow-emerald-900/50 transition-transform hover:scale-105"
                   >
                     Connect to Live AI
                   </button>
                   {error && <p className="text-red-400 mt-4 bg-black/50 p-2 rounded">{error}</p>}
                </div>
             </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Status Overlay */}
          {connected && (
             <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/60 backdrop-blur rounded-full px-4 py-2 text-emerald-400 border border-emerald-500/30">
                <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium">Live Session Active</span>
             </div>
          )}
       </div>

       {/* Controls */}
       {connected && (
         <div className="bg-slate-900/90 backdrop-blur border-t border-slate-800 p-6 pb-10">
            <div className="max-w-md mx-auto flex justify-center gap-6">
               <button 
                 onClick={() => setIsMuted(!isMuted)}
                 className={`p-4 rounded-full transition-colors ${isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-slate-700 hover:bg-slate-600'}`}
               >
                 {isMuted ? <MicOff className="text-white" /> : <Mic className="text-white" />}
               </button>

               <button 
                 onClick={() => cleanup()}
                 className="p-4 rounded-full bg-red-600 hover:bg-red-500 shadow-lg shadow-red-900/50"
               >
                 <X className="text-white" size={32} />
               </button>

               <button 
                 onClick={() => setIsVideoEnabled(!isVideoEnabled)}
                 className={`p-4 rounded-full transition-colors ${!isVideoEnabled ? 'bg-red-600 hover:bg-red-700' : 'bg-slate-700 hover:bg-slate-600'}`}
               >
                 {isVideoEnabled ? <VideoIcon className="text-white" /> : <VideoOff className="text-white" />}
               </button>
            </div>
            <p className="text-center text-slate-400 text-xs mt-4">
               {isVideoEnabled ? "Model is seeing your camera." : "Camera streaming paused."}
            </p>
         </div>
       )}
    </div>
  );
};

export default LiveExperience;