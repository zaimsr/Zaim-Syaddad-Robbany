/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Thermometer, 
  Droplets, 
  Lightbulb, 
  Power, 
  RefreshCcw, 
  Terminal,
  Activity,
  Settings,
  MessageSquare,
  Sparkles,
  Clock
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Relay {
  id: string;
  name: string;
  isOn: boolean;
}

interface State {
  relays: Relay[];
  sensors: {
    temperature: number;
    humidity: number;
    lastUpdate: string | null;
  };
  variations: {
    v1: boolean;
    v2: boolean;
  };
}

export default function App() {
  const [state, setState] = useState<State | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [voiceQuery, setVoiceQuery] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/state');
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error("Failed to fetch state:", err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000); // Poll every 3s
    return () => clearInterval(interval);
  }, []);

  const toggleRelay = async (id: string) => {
    try {
      await fetch(`/api/relay/${id}/toggle`, { method: 'POST' });
      addLog(`Relay ${id} toggled`);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleVariation = async (type: 'v1' | 'v2') => {
    try {
      await fetch(`/api/variation/${type}`, { method: 'POST' });
      addLog(`Variation ${type.toUpperCase()} toggled`);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const addLog = (msg: string) => {
    setLogs(prev => [{ msg, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 5));
  };

  const handleVoiceCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceQuery.trim()) return;
    addLog(`Sent command: ${voiceQuery}`);
    setVoiceQuery('');
    // In a real app, this might talk to the bot instance on server
  };

  if (!state) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center font-mono">
        <div className="flex flex-col items-center gap-4">
           <RefreshCcw className="w-8 h-8 text-orange-500 animate-spin" />
           <p className="text-gray-500">CONNECTING TO HUB...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans selection:bg-orange-500/30">

      {/* Header */}
      <header className="border-b border-white/10 p-4 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-500 rounded flex items-center justify-center">
              <RefreshCcw className="w-5 h-5 text-black" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">IOT CORE DASHBOARD</h1>
              <div className="flex items-center gap-2 text-[10px] text-gray-500 font-mono uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Live Sync Active
              </div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6">
             <div className="text-right">
                <div className="text-[10px] text-gray-500 uppercase font-mono tracking-wider">Server Local Time</div>
                <div className="text-sm font-mono">{format(new Date(), 'HH:mm:ss')}</div>
             </div>
             <button className="p-2 hover:bg-white/5 rounded-full transition-colors">
                <Settings className="w-5 h-5 text-gray-400" />
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Sensors & Controls */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Sensor Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#151515] border border-white/5 p-6 rounded-2xl relative overflow-hidden group">
              <div className="relative z-10 flex items-start justify-between">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-widest font-mono mb-1">Temperature</p>
                  <h2 className="text-5xl font-mono tracking-tighter">
                    {state.sensors.temperature.toFixed(1)}
                    <span className="text-2xl text-gray-500 ml-1">°C</span>
                  </h2>
                </div>
                <div className="p-3 bg-orange-500/10 rounded-xl">
                  <Thermometer className="w-6 h-6 text-orange-500" />
                </div>
              </div>
              <div className="absolute -bottom-6 -right-6 opacity-5 group-hover:opacity-10 transition-opacity">
                <Thermometer size={120} />
              </div>
            </div>

            <div className="bg-[#151515] border border-white/5 p-6 rounded-2xl relative overflow-hidden group">
              <div className="relative z-10 flex items-start justify-between">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-widest font-mono mb-1">Humidity</p>
                  <h2 className="text-5xl font-mono tracking-tighter">
                    {state.sensors.humidity.toFixed(0)}
                    <span className="text-2xl text-gray-500 ml-1">%</span>
                  </h2>
                </div>
                <div className="p-3 bg-blue-500/10 rounded-xl">
                  <Droplets className="w-6 h-6 text-blue-500" />
                </div>
              </div>
              <div className="absolute -bottom-6 -right-6 opacity-5 group-hover:opacity-10 transition-opacity">
                <Droplets size={120} />
              </div>
            </div>
          </div>

          {/* Relay Control Grid */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono text-gray-500 uppercase tracking-[0.2em] px-1">Appliance Control</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {state.relays.map((relay) => (
                <button
                  key={relay.id}
                  onClick={() => toggleRelay(relay.id)}
                  className={cn(
                    "group relative h-40 p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between",
                    relay.isOn 
                      ? "bg-orange-500 border-orange-400 text-black shadow-[0_0_30px_rgba(249,115,22,0.2)]" 
                      : "bg-[#151515] border-white/5 text-white hover:border-white/20"
                  )}
                >
                  <div className="flex justify-between items-start">
                    <div className={cn(
                      "p-2 rounded-lg",
                      relay.isOn ? "bg-black/10" : "bg-white/5"
                    )}>
                      <Lightbulb className="w-5 h-5" />
                    </div>
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      relay.isOn ? "bg-black/50 animate-pulse" : "bg-gray-700"
                    )} />
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-mono tracking-widest opacity-60 mb-1">Channel {relay.id}</div>
                    <div className="font-bold flex items-center justify-between">
                      {relay.name}
                      <Power className="w-4 h-4 opacity-40" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Chart Section */}
          <div className="bg-[#151515] border border-white/5 p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold">Environment Trends</h3>
              </div>
              <div className="flex gap-4 text-[10px] font-mono text-gray-500">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-orange-500" /> Temp
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-blue-500" /> Humidity
                </div>
              </div>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[
                  { time: '10:00', temp: 24, hum: 60 },
                  { time: '15:00', temp: state.sensors.temperature, hum: state.sensors.humidity },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="time" stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111', border: '1px solid #222', borderRadius: '8px' }}
                    labelStyle={{ color: '#666', fontSize: '10px' }}
                  />
                  <Line type="monotone" dataKey="temp" stroke="#f97316" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="hum" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: AI & System Logs */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Variation Controls */}
          <div className="bg-[#151515] border border-white/5 p-6 rounded-2xl space-y-4">
             <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-purple-500" />
                <h3 className="text-sm font-semibold">Lighting Variations</h3>
             </div>
             <div className="grid grid-cols-1 gap-2">
                <button 
                  onClick={() => toggleVariation('v1')}
                  className={cn(
                    "flex items-center justify-between p-3 rounded-xl border transition-all",
                    state.variations.v1 ? "bg-purple-500/10 border-purple-500/50 text-purple-400" : "bg-black/20 border-white/5 hover:border-white/10"
                  )}
                >
                  <span className="text-xs font-medium">Running variation (V1)</span>
                  <div className={cn("w-1.5 h-1.5 rounded-full", state.variations.v1 ? "bg-purple-500" : "bg-gray-700")} />
                </button>
                <button 
                  onClick={() => toggleVariation('v2')}
                  className={cn(
                    "flex items-center justify-between p-3 rounded-xl border transition-all",
                    state.variations.v2 ? "bg-purple-500/10 border-purple-500/50 text-purple-400" : "bg-black/20 border-white/5 hover:border-white/10"
                  )}
                >
                  <span className="text-xs font-medium">Blink variation (V2)</span>
                  <div className={cn("w-1.5 h-1.5 rounded-full", state.variations.v2 ? "bg-purple-500" : "bg-gray-700")} />
                </button>
             </div>
          </div>


          {/* Voice Command Bridge */}
          <div className="bg-[#151515] border border-white/10 p-6 rounded-2xl bg-gradient-to-br from-[#151515] to-[#0A0A0A]">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-orange-500" />
              <h3 className="text-sm font-semibold">Voice Command Bridge</h3>
            </div>
            <form onSubmit={handleVoiceCommand} className="relative">
              <input 
                type="text" 
                value={voiceQuery}
                onChange={(e) => setVoiceQuery(e.target.value)}
                placeholder="Nyalakan lampu..."
                className="w-full bg-black/40 border border-white/5 rounded-xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                disabled={isAiLoading}
              />
              <button 
                type="submit"
                className="absolute right-2 top-2 p-1.5 bg-orange-500 rounded-lg hover:bg-orange-600 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-black" />
              </button>
            </form>
            <p className="text-[10px] text-gray-500 mt-3 font-mono leading-relaxed">
              * Simulated voice inputs from Telegram are processed here via local command parsing.
            </p>
          </div>

          {/* System Logs */}
          <div className="bg-[#151515] border border-white/5 rounded-2xl flex flex-col overflow-hidden min-h-[300px]">
            <div className="p-4 border-b border-white/5 bg-black/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-gray-500" />
                <h3 className="text-[10px] font-mono uppercase tracking-widest text-gray-400">Activity Logs</h3>
              </div>
              <Clock className="w-3 h-3 text-gray-600" />
            </div>
            <div className="flex-1 p-4 font-mono text-[11px] space-y-3">
              {logs.length === 0 ? (
                <div className="text-gray-700 italic">Listening for system events...</div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="text-gray-600 shrink-0">[{log.time}]</span>
                    <span className={cn(
                      "break-words",
                      log.msg.startsWith('[AI]') ? "text-orange-400" : "text-gray-300"
                    )}>{log.msg}</span>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 bg-black/40 border-t border-white/5">
              <div className="flex items-center justify-between text-[9px] text-gray-600 uppercase tracking-widest">
                <span>Last Updated</span>
                <span>{state.sensors.lastUpdate ? format(new Date(state.sensors.lastUpdate), 'HH:mm') : 'None'}</span>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

