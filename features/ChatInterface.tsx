import React, { useState, useEffect, useRef } from 'react';
import { Send, Loader, Bot, Paperclip, X, Globe, MapPin, Zap, Brain, Image as ImageIcon, Film } from 'lucide-react';
import { streamChat, fileToPart } from '../services/geminiService';
import { ChatMessage } from '../types';
import { Part } from '@google/genai';

type ChatMode = 'standard' | 'fast' | 'thinking' | 'search' | 'maps';

const ChatInterface: React.FC = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: "Hello! I'm the Safety by Design AI assistant. I can help with analysis, search, maps, and complex reasoning.", timestamp: new Date() }
  ]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<ChatMode>('standard');
  const [attachments, setAttachments] = useState<File[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeAttachment = (idx: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  const getSystemInstruction = () => {
      switch(mode) {
          case 'thinking': return "You are a deep thinking AI. Use your thinking budget to solve complex problems.";
          case 'fast': return "You are a fast, concise AI assistant.";
          default: return "You are a helpful AI assistant. Provide accurate and safe information.";
      }
  };

  const getModelConfig = async () => {
      const baseConfig = {
          systemInstruction: getSystemInstruction()
      };

      switch (mode) {
          case 'fast':
              return { ...baseConfig, model: 'gemini-2.5-flash-lite' };
          case 'thinking':
              return { ...baseConfig, model: 'gemini-3-pro-preview', thinkingBudget: 32768 };
          case 'search':
              return { 
                  ...baseConfig, 
                  model: 'gemini-2.5-flash', 
                  tools: [{ googleSearch: {} }] 
              };
          case 'maps':
              // Get location
              let location = { latitude: 0, longitude: 0 };
              try {
                  const pos: GeolocationPosition = await new Promise((resolve, reject) => 
                      navigator.geolocation.getCurrentPosition(resolve, reject)
                  );
                  location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
              } catch (e) {
                  console.warn("Location access denied, defaulting to 0,0");
              }
              
              return { 
                  ...baseConfig, 
                  model: 'gemini-2.5-flash', 
                  tools: [{ googleMaps: {} }],
                  toolConfig: { retrievalConfig: { latLng: location } }
              };
          case 'standard':
          default:
              // If attachments are present, use Pro for better analysis
              if (attachments.length > 0) return { ...baseConfig, model: 'gemini-3-pro-preview' };
              return { ...baseConfig, model: 'gemini-3-pro-preview' };
      }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && attachments.length === 0) || loading) return;

    const userMsg: ChatMessage = { 
        role: 'user', 
        text: input + (attachments.length ? `\n[Attached ${attachments.length} files]` : ''), 
        timestamp: new Date() 
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    const currentAttachments = [...attachments];
    setAttachments([]);
    setLoading(true);

    // Build history
    // Note: In a real app, we would store the actual Parts (images/videos) in history. 
    // For this demo, we are only sending current attachments to the model for the current turn.
    // Previous image context isn't persisted in this simple state.
    const history = messages.map(m => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text }] as Part[]
    }));

    try {
      const config = await getModelConfig();
      const stream = await streamChat(input, history, currentAttachments, config);
      
      setMessages(prev => [...prev, { role: 'model', text: '', timestamp: new Date() }]);
      
      let fullResponse = "";
      
      for await (const chunk of stream) {
        // Grounding Metadata handling
        const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
        let groundingText = "";
        
        if (groundingMetadata?.groundingChunks) {
            const chunks = groundingMetadata.groundingChunks;
            chunks.forEach((c: any) => {
                if (c.web?.uri) {
                    groundingText += `\nSource: [${c.web.title || 'Web Result'}](${c.web.uri})`;
                }
                if (c.maps?.uri) {
                     // Check for review snippets or place answers
                    const title = c.maps.title || "Maps Result";
                    groundingText += `\nLocation: [${title}](${c.maps.uri})`;
                }
            });
        }

        const text = chunk.text || "";
        fullResponse += text;
        
        setMessages(prev => {
          const newArr = [...prev];
          const lastMsg = newArr[newArr.length - 1];
          lastMsg.text = fullResponse + (groundingText ? `\n\n--- Grounding Info ---${groundingText}` : "");
          return newArr;
        });
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', text: "Error: Could not generate response. Ensure you have permissions/API key if required.", timestamp: new Date() }]);
    } finally {
      setLoading(false);
    }
  };

  const modes: {id: ChatMode, icon: React.ElementType, label: string}[] = [
      { id: 'standard', icon: Bot, label: 'AI Chat (Pro)' },
      { id: 'fast', icon: Zap, label: 'Fast (Flash Lite)' },
      { id: 'thinking', icon: Brain, label: 'Deep Think' },
      { id: 'search', icon: Globe, label: 'Google Search' },
      { id: 'maps', icon: MapPin, label: 'Google Maps' },
  ];

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-transparent">
       {/* Mode Selector */}
       <div className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 p-2">
           <div className="flex gap-2 overflow-x-auto no-scrollbar max-w-4xl mx-auto px-2">
               {modes.map(m => (
                   <button
                       key={m.id}
                       onClick={() => setMode(m.id)}
                       className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors border ${
                           mode === m.id 
                           ? 'bg-emerald-600 border-emerald-500 text-white' 
                           : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                       }`}
                   >
                       <m.icon size={14} />
                       {m.label}
                   </button>
               ))}
           </div>
       </div>

       <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
               <div className={`max-w-[85%] md:max-w-[75%] p-4 rounded-2xl ${
                 msg.role === 'user' 
                 ? 'bg-emerald-600 text-white rounded-br-none' 
                 : 'bg-slate-800/90 backdrop-blur text-slate-200 rounded-bl-none border border-slate-700'
               }`}>
                  {msg.role === 'model' && (
                      <div className="flex items-center gap-2 mb-2 text-emerald-400 text-xs font-bold uppercase border-b border-slate-700/50 pb-1">
                          <Bot size={12}/> {mode === 'thinking' && msg.text.length > 50 ? 'Thinking AI' : 'Safety AI'}
                      </div>
                  )}
                  <div className="prose prose-invert max-w-none text-sm md:text-base break-words whitespace-pre-wrap">
                    {msg.text.split('--- Grounding Info ---')[0]}
                  </div>
                  {msg.text.includes('--- Grounding Info ---') && (
                      <div className="mt-3 pt-2 border-t border-slate-600/50 text-xs text-emerald-300 bg-slate-900/50 p-2 rounded">
                          <div className="font-semibold mb-1">Sources & Grounding:</div>
                          <div className="whitespace-pre-wrap">{msg.text.split('--- Grounding Info ---')[1]}</div>
                      </div>
                  )}
               </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
       </div>

       {/* Input Area */}
       <div className="p-4 bg-slate-900/90 backdrop-blur border-t border-slate-700">
          <div className="max-w-4xl mx-auto">
              {attachments.length > 0 && (
                  <div className="flex gap-2 mb-2 overflow-x-auto pb-2">
                      {attachments.map((file, idx) => (
                          <div key={idx} className="relative bg-slate-800 border border-slate-600 rounded-lg p-2 pr-8 text-xs text-slate-200 flex items-center gap-2">
                              {file.type.startsWith('image') ? <ImageIcon size={14} /> : <Film size={14} />}
                              <span className="truncate max-w-[100px]">{file.name}</span>
                              <button onClick={() => removeAttachment(idx)} className="absolute right-1 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-700 rounded-full">
                                  <X size={12} />
                              </button>
                          </div>
                      ))}
                  </div>
              )}
              
              <form onSubmit={handleSubmit} className="flex gap-2">
                 <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors border border-slate-700"
                 >
                    <Paperclip size={20} />
                 </button>
                 <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileSelect} 
                    className="hidden" 
                    multiple 
                    accept="image/*,video/*,audio/*"
                 />

                 <input
                   type="text"
                   value={input}
                   onChange={(e) => setInput(e.target.value)}
                   placeholder={mode === 'standard' ? "Ask anything, attach images/videos for analysis..." : "Enter your query..."}
                   className="flex-1 bg-slate-800 border-slate-700 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                 />
                 <button 
                   type="submit" 
                   disabled={loading || (!input.trim() && attachments.length === 0)}
                   className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl px-6 py-3 transition-colors"
                 >
                   {loading ? <Loader className="animate-spin" /> : <Send />}
                 </button>
              </form>
          </div>
       </div>
    </div>
  );
};

export default ChatInterface;