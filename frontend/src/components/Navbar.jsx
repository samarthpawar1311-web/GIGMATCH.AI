import React from 'react';
import { Briefcase, UserCheck, ShieldCheck, Sparkles, Cpu, Bot } from 'lucide-react';

export default function Navbar({ activeRole, setActiveRole, backendConnected, onOpenVoiceHire }) {
  // Three primary portals as required for industrial B2B operations
  const mainPortals = [
    { id: 'business', label: 'Business Portal', icon: Briefcase },
    { id: 'worker', label: 'Talent Portal', icon: UserCheck },
    { id: 'admin', label: 'Admin Portal', icon: ShieldCheck },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Logo & Platform Identity */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveRole('business')}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-100 font-bold">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-slate-900 tracking-tight text-lg">GigMatch AI</span>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full">
                  B2B Platform
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">AI-assisted workforce hiring</p>
            </div>
          </div>

          {/* Three Primary Portals */}
          <nav className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs sm:text-sm">
            {mainPortals.map((item) => {
              const Icon = item.icon;
              const isActive = activeRole === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveRole(item.id)}
                  className={`px-3.5 py-1.5 rounded-lg font-medium transition-all flex items-center space-x-1.5 cursor-pointer ${isActive
                      ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Secondary AI Tools & System Status */}
          <div className="flex items-center space-x-2.5 text-xs">
            {/* Secondary: Matching Engine Simulator */}
            <button
              type="button"
              onClick={() => setActiveRole(activeRole === 'engine' ? 'business' : 'engine')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center space-x-1.5 transition-all cursor-pointer ${activeRole === 'engine'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs font-semibold'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              title="6-Factor Algorithmic Simulation Sandbox"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span className="hidden md:inline">AI Matching Tools</span>
            </button>

            {/* VoiceHire Assistant Quick Launcher */}
            {onOpenVoiceHire && (
              <button
                type="button"
                onClick={onOpenVoiceHire}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold flex items-center space-x-1 transition-all cursor-pointer"
                title="Open VoiceHire AI Assistant"
              >
                <Bot className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden lg:inline">VoiceHire</span>
              </button>
            )}

            {/* Backend Connection Status Badge */}
            <div className="hidden sm:flex items-center pl-1 border-l border-slate-200 text-[11px]">
              {backendConnected ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  <span className="w-1.5 h-1.5 mr-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  Backend Connected
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-medium" title="Node.js REST API offline on http://localhost:5000. Running in Demo Mode using local data cache.">
                  <span className="w-1.5 h-1.5 mr-1.5 bg-amber-500 rounded-full"></span>
                  Backend Offline • Demo Mode
                </span>
              )}
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}
