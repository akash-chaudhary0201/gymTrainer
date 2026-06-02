"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";
import { Sparkles, Calendar, Target, Award, ArrowUpRight } from "lucide-react";

interface HistoryDataPoint {
  date: string;
  maxWeight: number;
  maxReps: number;
  estimated1RM: number;
  totalSets: number;
}

interface ExerciseHistoryGroup {
  exerciseId: string;
  exerciseName: string;
  category: string;
  dataPoints: HistoryDataPoint[];
}

interface ProgressChartsProps {
  historyData: ExerciseHistoryGroup[];
}

export default function ProgressCharts({ historyData }: ProgressChartsProps) {
  const [selectedGroupIndex, setSelectedGroupIndex] = useState<number>(0);

  if (historyData.length === 0) {
    return (
      <div className="text-center py-12 bg-zinc-900/30 border border-zinc-800/80 rounded-3xl p-8 backdrop-blur-sm max-w-xl mx-auto shadow-xl">
        <Award className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-white">No Logs Found Yet</h3>
        <p className="text-xs text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          Once you complete and log sets on your Dashboard, your progress charts and training analytics will automatically generate here.
        </p>
      </div>
    );
  }

  const selectedGroup = historyData[selectedGroupIndex];
  const points = selectedGroup.dataPoints;

  // Analytical calculations
  const totalSessions = points.length;
  const isPlank = selectedGroup.exerciseName.toLowerCase().includes("plank");
  
  const startingVal = points[0]?.[isPlank ? "maxReps" : "maxWeight"] || 0;
  const currentVal = points[points.length - 1]?.[isPlank ? "maxReps" : "maxWeight"] || 0;
  const prVal = Math.max(...points.map(p => isPlank ? p.maxReps : p.maxWeight));
  const pr1RM = isPlank ? 0 : Math.max(...points.map(p => p.estimated1RM));

  let percentIncrease = 0;
  if (startingVal > 0) {
    percentIncrease = Math.round(((currentVal - startingVal) / startingVal) * 100);
  }

  // Format date for X-Axis labels
  const chartData = points.map(p => {
    // Parse YYYY-MM-DD to e.g. "Jun 2"
    const [_, m, d] = p.date.split("-");
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthIndex = parseInt(m, 10) - 1;
    const formattedDate = `${monthNames[monthIndex] || m} ${d}`;
    return {
      ...p,
      displayDate: formattedDate,
      // Recharts fields
      "Max Weight (kg)": p.maxWeight,
      "Estimated 1RM (kg)": Math.round(p.estimated1RM * 10) / 10,
      "Duration / Reps": p.maxReps,
    };
  });

  return (
    <div className="space-y-6">
      {/* Exercise Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-zinc-950/20 border border-zinc-800/60 p-4 rounded-2xl backdrop-blur-sm">
        <div>
          <h2 className="text-sm font-extrabold text-white tracking-tight uppercase">Strength Analytics</h2>
          <p className="text-3xs text-zinc-400 mt-1">Select an exercise below to review your 3-month performance charts.</p>
        </div>

        <select
          id="exercise-select"
          value={selectedGroupIndex}
          onChange={(e) => setSelectedGroupIndex(parseInt(e.target.value))}
          className="w-full sm:w-64 px-3 py-2 bg-zinc-900 border border-zinc-800 focus:border-cyan-500 rounded-xl text-xs font-semibold text-white focus:outline-none transition-colors"
        >
          {historyData.map((group, idx) => (
            <option key={group.exerciseId} value={idx}>
              {group.exerciseName} ({group.category})
            </option>
          ))}
        </select>
      </div>

      {/* Analytics Dashboard Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Personal Record Card */}
        <div className="bg-zinc-900/30 border border-zinc-850 p-4 rounded-2xl">
          <span className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase block">Personal Record (PR)</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-white">{prVal}</span>
            <span className="text-3xs font-extrabold text-zinc-400 uppercase tracking-widest">{isPlank ? "sec" : "kg"}</span>
          </div>
          <span className="text-[10px] text-zinc-400 mt-1 block">Maximum load achieved</span>
        </div>

        {/* 1RM PR Card (if weight exercise) */}
        {!isPlank ? (
          <div className="bg-zinc-900/30 border border-zinc-850 p-4 rounded-2xl">
            <span className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase block">Estimated 1-Rep Max</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-black text-cyan-400">{Math.round(pr1RM * 10) / 10}</span>
              <span className="text-3xs font-extrabold text-cyan-500 uppercase tracking-widest">kg</span>
            </div>
            <span className="text-[10px] text-zinc-400 mt-1 block">Theoretical single max rep</span>
          </div>
        ) : (
          <div className="bg-zinc-900/30 border border-zinc-850 p-4 rounded-2xl">
            <span className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase block">Total Duration</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-black text-cyan-400">{points.reduce((sum, p) => sum + p.maxReps, 0)}</span>
              <span className="text-3xs font-extrabold text-cyan-500 uppercase tracking-widest">sec</span>
            </div>
            <span className="text-[10px] text-zinc-400 mt-1 block">Accumulated core hold time</span>
          </div>
        )}

        {/* Growth Card */}
        <div className="bg-zinc-900/30 border border-zinc-850 p-4 rounded-2xl">
          <span className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase block">Strength Growth</span>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-xl font-black text-emerald-400 flex items-center">
              {percentIncrease >= 0 ? "+" : ""}{percentIncrease}%
            </span>
            {percentIncrease > 0 && <ArrowUpRight className="w-4 h-4 text-emerald-400 stroke-[3]" />}
          </div>
          <span className="text-[10px] text-zinc-400 mt-1 block">Progression since Day 1</span>
        </div>

        {/* Consistency Card */}
        <div className="bg-zinc-900/30 border border-zinc-850 p-4 rounded-2xl">
          <span className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase block">Total Sessions</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-violet-400">{totalSessions}</span>
            <span className="text-3xs font-extrabold text-violet-500 uppercase tracking-widest">days</span>
          </div>
          <span className="text-[10px] text-zinc-400 mt-1 block">Completed workout log count</span>
        </div>
      </div>

      {/* Recharts Graphical Chart Container */}
      <div className="bg-zinc-900/20 border border-zinc-850 p-5 rounded-2xl shadow-xl backdrop-blur-xs">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Award className="w-4 h-4 text-cyan-400" />
            Progression Curve
          </h3>
          <span className="text-[10px] font-semibold text-zinc-500">
            {selectedGroup.exerciseName}
          </span>
        </div>

        <div className="w-full h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
            >
              <defs>
                <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.1}/>
                </linearGradient>
                <linearGradient id="color1RM" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              
              <XAxis
                dataKey="displayDate"
                stroke="#71717a"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                dy={8}
              />
              
              <YAxis
                stroke="#71717a"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                dx={-8}
              />
              
              <Tooltip
                contentStyle={{
                  backgroundColor: "#09090b",
                  border: "1px solid #27272a",
                  borderRadius: "12px",
                  fontSize: "11px",
                  color: "#f4f4f5",
                }}
              />
              
              {isPlank ? (
                <Line
                  type="monotone"
                  dataKey="Duration / Reps"
                  stroke="#06b6d4"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: "#09090b" }}
                  activeDot={{ r: 6 }}
                />
              ) : (
                <>
                  <Line
                    type="monotone"
                    dataKey="Max Weight (kg)"
                    stroke="#06b6d4"
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2, fill: "#09090b" }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Estimated 1RM (kg)"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {!isPlank && (
          <div className="flex justify-center gap-6 mt-2 text-[10px] font-semibold text-zinc-500">
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-cyan-500 rounded" />
              <span>Max Weight Lifted (kg)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-violet-500 border-dashed border-t rounded" />
              <span>Estimated 1-Rep Max (kg)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
