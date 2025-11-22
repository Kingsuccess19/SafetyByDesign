import React, { useState, useRef } from 'react';
import { Mic, Play, Square, Volume2, FileAudio, Upload, Loader, FileText } from 'lucide-react';
import { generateSpeech, decode, decodeAudioData, transcribeAudio } from '../services/geminiService';

type Mode = 'tts' | 'transcribe';

const SpeechGenerator: React.FC = () => {
  const [mode, setMode] = useState<Mode>('tts');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [transcription, setTranscription] = useState('');
  
  // Audio context refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSpeak = async () => {
    if (!text) return;
    if (sourceRef.current) {
      sourceRef.current.stop();
      setIsPlaying(false);
    }
    setLoading(true);
    try {
      const response = await generateSpeech(text);
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.onended = () => setIsPlaying(false);
        sourceRef.current = source;
        source.start();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error("TTS Error", error);
      alert("Failed to generate speech.");
    } finally {
      setLoading(false);
    }
  };

  const handleTranscribe = async () => {
      if (!audioFile) return;
      setLoading(true);
      setTranscription('');
      try {
          const text = await transcribeAudio(audioFile);
          setTranscription(text || "No text found.");
      } catch (e) {
          console.error(e);
          setTranscription("Error transcribing audio.");
      } finally {
          setLoading(false);
      }
  };

  const handleStop = () => {
    if (sourceRef.current) {
      sourceRef.current.stop();
      setIsPlaying(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-slate-800/90 backdrop-blur rounded-2xl p-8 border border-slate-700 shadow-xl">
        
        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-slate-700 pb-4">
            <button 
                onClick={() => setMode('tts')}
                className={`flex items-center gap-2 pb-2 text-lg font-bold transition-colors border-b-2 ${mode === 'tts' ? 'text-emerald-500 border-emerald-500' : 'text-slate-400 border-transparent'}`}
            >
                <Volume2 size={20} /> Text-to-Speech
            </button>
            <button 
                onClick={() => setMode('transcribe')}
                className={`flex items-center gap-2 pb-2 text-lg font-bold transition-colors border-b-2 ${mode === 'transcribe' ? 'text-emerald-500 border-emerald-500' : 'text-slate-400 border-transparent'}`}
            >
                <FileAudio size={20} /> Transcribe Audio
            </button>
        </div>

        {mode === 'tts' ? (
            <>
                <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter text to convert to speech..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none h-40 resize-none mb-6"
                />
                <div className="flex gap-4">
                <button
                    onClick={handleSpeak}
                    disabled={loading || !text}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors flex justify-center items-center gap-2"
                >
                    {loading ? 'Generating...' : isPlaying ? 'Restart' : <><Play size={18}/> Speak</>}
                </button>
                {isPlaying && (
                    <button
                    onClick={handleStop}
                    className="px-6 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors flex justify-center items-center gap-2"
                    >
                    <Square size={18} fill="currentColor" /> Stop
                    </button>
                )}
                </div>
            </>
        ) : (
            <>
                <div className="bg-slate-900 p-6 rounded-xl border border-dashed border-slate-600 text-center mb-6">
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                  />
                  <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer text-slate-400 hover:text-white transition-colors">
                      <Upload className="mx-auto mb-2" size={32} />
                      <p>{audioFile ? audioFile.name : "Click to upload audio file"}</p>
                  </div>
                </div>

                <button
                    onClick={handleTranscribe}
                    disabled={loading || !audioFile}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors flex justify-center items-center gap-2 mb-6"
                >
                    {loading ? <Loader className="animate-spin"/> : <FileText size={18}/>}
                    {loading ? 'Transcribing...' : 'Transcribe'}
                </button>

                {transcription && (
                    <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 max-h-60 overflow-y-auto">
                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Result</h4>
                        <p className="text-slate-200 whitespace-pre-wrap">{transcription}</p>
                    </div>
                )}
            </>
        )}
      </div>
    </div>
  );
};

export default SpeechGenerator;