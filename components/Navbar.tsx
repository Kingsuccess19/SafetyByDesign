import React from 'react';
import { View } from '../types';
import { ShieldCheck, MessageSquare, Image as ImageIcon, Video, Mic, Activity, Users } from 'lucide-react';

interface NavbarProps {
  currentView: View;
  onNavigate: (view: View) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const navItems = [
    { view: View.HOME, label: 'Safety', icon: ShieldCheck },
    { view: View.CHAT, label: 'Chat', icon: MessageSquare },
    { view: View.IMAGE, label: 'Image', icon: ImageIcon },
    { view: View.VIDEO, label: 'Veo', icon: Video },
    { view: View.SPEECH, label: 'Speech', icon: Mic },
    { view: View.LIVE, label: 'Live', icon: Activity },
    { view: View.TEAM, label: 'Team', icon: Users },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center cursor-pointer" onClick={() => onNavigate(View.HOME)}>
            <ShieldCheck className="h-8 w-8 text-emerald-500" />
            <span className="ml-2 text-xl font-bold text-white">Safety<span className="text-emerald-500">ByDesign</span></span>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              {navItems.map((item) => (
                <button
                  key={item.view}
                  onClick={() => onNavigate(item.view)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${
                    currentView === item.view
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <item.icon size={16} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          {/* Mobile menu button omitted for brevity, using horizontal scroll on mobile instead */}
          <div className="md:hidden overflow-x-auto flex space-x-2 pb-2 pt-2 no-scrollbar">
             {navItems.map((item) => (
                <button
                  key={item.view}
                  onClick={() => onNavigate(item.view)}
                  className={`whitespace-nowrap px-3 py-2 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                    currentView === item.view
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <item.icon size={14} />
                  {item.label}
                </button>
              ))}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;