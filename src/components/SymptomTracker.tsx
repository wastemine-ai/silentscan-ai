import React, { useState } from "react";
import { Activity, Plus, Trash2, Calendar, TrendingUp, AlertCircle, Sparkles } from "lucide-react";
import { SymptomLog } from "../types";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

interface SymptomTrackerProps {
  logs: SymptomLog[];
  onAddLog: (log: Omit<SymptomLog, "id">) => void;
  onDeleteLog: (id: string) => void;
}

const COMMON_SYMPTOMS = [
  "Headache / Migraine",
  "Bloating / Indigestion",
  "Fatigue / Lethargy",
  "Joint Pain / Inflammation",
  "Brain Fog",
  "Acid Reflux / Heartburn",
  "Nausea",
  "Muscle Cramps"
];

export default function SymptomTracker({ logs, onAddLog, onDeleteLog }: SymptomTrackerProps) {
  const [name, setName] = useState("");
  const [severity, setSeverity] = useState(5);
  const [notes, setNotes] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddLog({
      date: new Date().toISOString().split("T")[0],
      name: name.trim(),
      severity,
      notes: notes.trim() || undefined,
    });
    setName("");
    setSeverity(5);
    setNotes("");
  };

  // Filter logs for rendering in the chart and list
  const filteredLogs = logs.filter(log => selectedFilter === "All" || log.name === selectedFilter);

  // Prepare data for Recharts (Sorted by date ascending)
  const chartData = [...filteredLogs]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(log => ({
      date: log.date,
      severity: log.severity,
      name: log.name,
    }));

  // Unique symptom types for filtering
  const symptomTypes = ["All", ...Array.from(new Set(logs.map(l => l.name)))];

  const getSeverityColor = (sev: number) => {
    if (sev <= 3) return "bg-emerald-50 text-emerald-700 border-emerald-100";
    if (sev <= 7) return "bg-amber-50 text-amber-700 border-amber-100";
    return "bg-rose-50 text-rose-700 border-rose-100";
  };

  return (
    <div id="symptom_tracker" className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-lg">Symptom Log & Progress Tracker</h3>
            <p className="text-xs text-slate-400">Track and analyze physical metrics over time</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Log Symptom Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-4 space-y-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
          <h4 className="font-semibold text-slate-700 text-sm flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-blue-500" />
            Log Current Symptom
          </h4>

          {/* Quick Select Buttons */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Quick Select</label>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_SYMPTOMS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setName(sym)}
                  className={`text-[10px] px-2 py-1 rounded-full border transition cursor-pointer ${
                    name === sym
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {sym.split(" / ")[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Entry */}
          <div>
            <label htmlFor="symptom_name_input" className="block text-xs font-medium text-slate-500 mb-1">Or Enter Custom Symptom</label>
            <input
              id="symptom_name_input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Stomach Cramp, Dizziness"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Severity Slider */}
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
              <label htmlFor="symptom_severity_slider">Clinical Severity</label>
              <span className={`px-2 py-0.5 rounded font-bold ${
                severity <= 3 ? "text-emerald-600 bg-emerald-50" : severity <= 7 ? "text-amber-600 bg-amber-50" : "text-rose-600 bg-rose-50"
              }`}>
                {severity} / 10
              </span>
            </div>
            <input
              id="symptom_severity_slider"
              type="range"
              min="1"
              max="10"
              value={severity}
              onChange={(e) => setSeverity(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>Mild</span>
              <span>Moderate</span>
              <span>Severe</span>
            </div>
          </div>

          {/* Clinical Notes */}
          <div>
            <label htmlFor="symptom_notes_textarea" className="block text-xs font-medium text-slate-500 mb-1">Clinical Notes (Triggers, Foods Eaten)</label>
            <textarea
              id="symptom_notes_textarea"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g., Felt 30 mins after consuming high-glycemic white rice."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Episode to Vault
          </button>
        </form>

        {/* Right Side: Charts & List of Records */}
        <div className="lg:col-span-8 space-y-5">
          {/* Chart Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
              Symptom Severity Timeline
            </h4>
            
            {symptomTypes.length > 2 && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Filter Chart:</span>
                <select
                  value={selectedFilter}
                  onChange={(e) => setSelectedFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {symptomTypes.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Recharts Container */}
          <div className="h-56 bg-slate-50/50 rounded-xl p-4 border border-slate-100 flex items-center justify-center">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fill: "#94a3b8", fontSize: 10 }} 
                    stroke="#cbd5e1"
                  />
                  <YAxis 
                    domain={[0, 10]} 
                    tick={{ fill: "#94a3b8", fontSize: 10 }} 
                    stroke="#cbd5e1"
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", borderRadius: "8px", border: "none", color: "#f8fafc" }}
                    labelStyle={{ color: "#94a3b8", fontSize: "10px" }}
                  />
                  <ReferenceLine y={7} label={{ value: 'Severe Threshold', fill: '#f43f5e', fontSize: 9 }} stroke="#f43f5e" strokeDasharray="3 3" />
                  <Line 
                    type="monotone" 
                    dataKey="severity" 
                    stroke="#2563eb" 
                    strokeWidth={2.5} 
                    activeDot={{ r: 6 }} 
                    dot={{ fill: "#2563eb", strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-400 space-y-2">
                <AlertCircle className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-sm">No historical logs matched. Enter data on the left.</p>
              </div>
            )}
          </div>

          {/* List of Recent Logged Episodes */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Recent Clinical Logs
            </h4>
            <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="bg-white border border-slate-100 hover:border-slate-200 p-3 rounded-xl flex justify-between items-start gap-4 transition group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold border ${getSeverityColor(log.severity)}`}>
                        Sev {log.severity}
                      </span>
                      <h5 className="font-semibold text-slate-700 text-sm">{log.name}</h5>
                    </div>
                    {log.notes && (
                      <p className="text-xs text-slate-500 italic">“{log.notes}”</p>
                    )}
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <Calendar className="w-3 h-3" />
                      <span>Logged on {log.date}</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => onDeleteLog(log.id)}
                    className="p-1 text-slate-300 hover:text-rose-500 rounded-lg hover:bg-slate-50 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Delete record from vault"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-center py-6 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                  All clinical logs are currently blank. Encrypt some logs using the panel on the left!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
