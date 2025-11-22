import React, { useState } from 'react';
import Navbar from './components/Navbar';
import ChatInterface from './features/ChatInterface';
import ImageGenerator from './features/ImageGenerator';
import VideoGenerator from './features/VideoGenerator';
import SpeechGenerator from './features/SpeechGenerator';
import LiveExperience from './features/LiveExperience';
import TeamSection from './components/TeamSection';
import { View } from './types';
import { ShieldCheck, Zap, Brain, Search, Map, Film } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.HOME);

  const renderView = () => {
    switch (currentView) {
      case View.CHAT: return <ChatInterface />;
      case View.IMAGE: return <ImageGenerator />;
      case View.VIDEO: return <VideoGenerator />;
      case View.SPEECH: return <SpeechGenerator />;
      case View.LIVE: return <LiveExperience />;
      case View.TEAM: return <TeamSection />;
      case View.HOME:
      default:
        return <HomeView onNavigate={setCurrentView} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#020b1c] via-[#012918] to-[#020b1c] text-slate-100 font-sans relative selection:bg-emerald-500/30">
      {/* Animated Flag Background */}
      <div className="fixed inset-0 z-0 opacity-30 pointer-events-none overflow-hidden">
          {/* Nigeria Flag Gradient (Green-White-Green) - Top Left */}
          <div className="absolute top-[-20%] left-[-10%] w-[60vw] h-[60vw] rounded-full blur-[100px] animate-float-slow"
               style={{ background: 'linear-gradient(135deg, #008751 30%, #ffffff 50%, #008751 70%)' }} />

          {/* Sierra Leone Flag Gradient (Green-White-Blue) - Top Right */}
          <div className="absolute top-[10%] right-[-20%] w-[50vw] h-[50vw] rounded-full blur-[90px] animate-float-medium"
               style={{ background: 'linear-gradient(225deg, #1EB53A 30%, #ffffff 50%, #0072C6 70%)' }} />

          {/* Kenya Flag Gradient (Black-Red-Green) - Bottom Center */}
          <div className="absolute bottom-[-20%] left-[20%] w-[70vw] h-[70vw] rounded-full blur-[110px] animate-float-fast"
               style={{ background: 'linear-gradient(0deg, #000000 30%, #BB0000 50%, #006600 70%)' }} />
          
          {/* Dark Overlay to blend flags with blue/green theme */}
          <div className="absolute inset-0 bg-[#020b1c]/40" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar currentView={currentView} onNavigate={setCurrentView} />
        <main className="flex-1">
          {renderView()}
        </main>
      </div>
    </div>
  );
};

const HomeView: React.FC<{ onNavigate: (v: View) => void }> = ({ onNavigate }) => (
  <div className="relative overflow-hidden">
    {/* Hero Section */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32 relative z-10">
      
      {/* Robot Guide Left */}
      <div className="absolute left-4 top-24 hidden xl:block animate-float-slow cursor-help z-20">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-full blur opacity-20 group-hover:opacity-60 transition duration-500"></div>
            <img 
                src="https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=250&h=250" 
                alt="AI Guide Bot" 
                className="relative w-40 h-40 rounded-full border-2 border-slate-600/50 object-cover shadow-2xl grayscale hover:grayscale-0 transition-all duration-500"
            />
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/90 text-emerald-400 text-xs px-3 py-1 rounded-full border border-emerald-500/30 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                I'm here to guide you!
            </div>
          </div>
      </div>

      {/* Robot Guide Right */}
      <div className="absolute right-4 top-40 hidden xl:block animate-float-medium cursor-help z-20">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-full blur opacity-20 group-hover:opacity-60 transition duration-500"></div>
            <img 
                src="https://images.unsplash.com/photo-1535378437268-27142d6c09c0?auto=format&fit=crop&q=80&w=250&h=250" 
                alt="AI Assistant Bot" 
                className="relative w-40 h-40 rounded-full border-2 border-slate-600/50 object-cover shadow-2xl grayscale hover:grayscale-0 transition-all duration-500"
            />
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/90 text-cyan-400 text-xs px-3 py-1 rounded-full border border-cyan-500/30 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                Safety & Intelligence
            </div>
          </div>
      </div>

      <div className="text-center">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-8 drop-shadow-lg">
          AI Solutions <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
            Safety by Design
          </span>
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-xl text-slate-200 mb-12 drop-shadow-md font-medium">
          Experience the full spectrum of Gemini AI capabilities through a secure, safety-first lens. Built by PLP Engineering Students from Nigeria, Sierra Leone, and Kenya.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
           <button onClick={() => onNavigate(View.LIVE)} className="px-8 py-4 bg-emerald-600 hover:bg-emerald-500 rounded-full font-bold text-lg transition-all shadow-lg shadow-emerald-900/50 flex items-center gap-2">
             <Zap size={20} /> Try Live Experience
           </button>
           <button onClick={() => onNavigate(View.CHAT)} className="px-8 py-4 bg-slate-800/80 hover:bg-slate-700/80 backdrop-blur border border-slate-600 rounded-full font-bold text-lg transition-all flex items-center gap-2">
             <Brain size={20} /> Chat & Reason
           </button>
        </div>
      </div>
    </div>

    {/* Feature Grid */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
       <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <FeatureCard 
             icon={<Brain className="text-purple-400" size={32}/>}
             title="Advanced Reasoning"
             desc="Utilizing Gemini 3.0 Pro for thinking, analysis, and complex problem solving."
          />
          <FeatureCard 
             icon={<Film className="text-pink-400" size={32}/>}
             title="Veo Video Generation"
             desc="Create cinematic videos from text or image prompts using Veo 3.1."
          />
          <FeatureCard 
             icon={<Map className="text-blue-400" size={32}/>}
             title="Grounded Knowledge"
             desc="Real-world data integration with Google Search and Maps grounding."
          />
           <FeatureCard 
             icon={<Zap className="text-yellow-400" size={32}/>}
             title="Fast & Lite"
             desc="Ultra-low latency responses using the new Gemini 2.5 Flash Lite model."
          />
          <FeatureCard 
             icon={<Search className="text-green-400" size={32}/>}
             title="Multimodal Analysis"
             desc="Upload images and video for deep understanding and analysis."
          />
          <FeatureCard 
             icon={<ShieldCheck className="text-emerald-400" size={32}/>}
             title="Safety First"
             desc="Engineered with safety guardrails and responsible AI principles at the core."
          />
       </div>
    </div>
  </div>
);

const FeatureCard: React.FC<{icon: React.ReactNode, title: string, desc: string}> = ({icon, title, desc}) => (
  <div className="bg-slate-900/60 backdrop-blur p-8 rounded-2xl border border-slate-700 hover:border-emerald-500/50 transition-colors shadow-lg">
     <div className="mb-4 bg-slate-800/50 w-16 h-16 rounded-xl flex items-center justify-center">
       {icon}
     </div>
     <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
     <p className="text-slate-400">{desc}</p>
  </div>
);

export default App;