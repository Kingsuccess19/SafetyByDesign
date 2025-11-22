import React from 'react';
import { Github, Mail, Phone, Twitter, MapPin } from 'lucide-react';
import { Developer } from '../types';

const developers: Developer[] = [
  { name: 'DubaKanu', github: 'DubaKanu', role: 'AI Engineer', region: 'Sierra Leone' },
  { name: 'Kingsuccess19', github: 'Kingsuccess19', role: 'Frontend Specialist', region: 'Nigeria' },
  { name: 'PaulNthesi254', github: 'PaulNthesi254', role: 'Backend & AI Logic', region: 'Kenya' },
];

const phones = [
  '+234 813 885 0702',
  '+250 793 224 196',
  '+254 718 814 876',
  '+234 802 772 5312',
  '+254 759 500 099'
];

const TeamSection: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
          Meet the <span className="text-emerald-500">PLP Team</span>
        </h2>
        <p className="mt-4 text-lg text-slate-300">
          Collaborative AI Engineering Students from Nigeria, Sierra Leone, and Kenya.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        {developers.map((dev) => (
          <div key={dev.name} className="bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700 hover:border-emerald-500 transition-colors">
            <div className="h-16 w-16 bg-emerald-900/50 rounded-full flex items-center justify-center mb-4 mx-auto text-emerald-400 text-2xl font-bold">
              {dev.name.charAt(0)}
            </div>
            <h3 className="text-xl font-bold text-white text-center mb-2">{dev.name}</h3>
            <div className="flex items-center justify-center gap-2 text-sm text-emerald-400 mb-4">
              <MapPin size={14} />
              <span>{dev.region}</span>
            </div>
            <div className="flex justify-center gap-4">
              <a href={`https://github.com/${dev.github}`} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-white flex items-center gap-1">
                <Github size={18} /> GitHub
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 rounded-2xl p-8 border border-slate-700">
        <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Mail className="text-emerald-500" /> Contact Us
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
             <h4 className="text-sm font-semibold text-emerald-500 uppercase tracking-wider mb-4">Social & Email</h4>
             <div className="space-y-4">
                <div className="flex items-center gap-3 text-slate-300">
                  <Mail size={20} />
                  <a href="mailto:kariukijohnpaul08@gmail.com" className="hover:text-white">kariukijohnpaul08@gmail.com</a>
                </div>
                <div className="flex items-center gap-3 text-slate-300">
                  <Twitter size={20} />
                  <a href="https://twitter.com/patrickadah13" target="_blank" rel="noreferrer" className="hover:text-white">@patrickadah13</a>
                </div>
             </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-emerald-500 uppercase tracking-wider mb-4">Phone / WhatsApp</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {phones.map(phone => (
                <div key={phone} className="flex items-center gap-2 text-slate-300 bg-slate-800/50 px-3 py-2 rounded-lg">
                  <Phone size={16} className="text-emerald-500" />
                  <span className="text-sm">{phone}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamSection;