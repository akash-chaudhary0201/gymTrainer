"use client";

import { useState } from "react";
import { saveSetAction, deleteSetAction } from "@/app/actions/workout";
import { Check, Plus, Trash2, Sparkles, TrendingUp, HelpCircle } from "lucide-react";

interface SetLogData {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  completed: boolean;
}

interface ExerciseTrackerCardProps {
  exerciseId: string;
  exerciseName: string;
  exerciseDescription: string | null;
  dateString: string;
  initialSets: SetLogData[];
  aiSuggestion: {
    weight: number;
    reps: number;
    sets: number;
    reasoning: string;
  } | null;
  lastWorkoutLog: {
    dateString: string;
    sets: {
      setNumber: number;
      weight: number;
      reps: number;
    }[];
  } | null;
}

export default function ExerciseTrackerCard({
  exerciseId,
  exerciseName,
  exerciseDescription,
  dateString,
  initialSets,
  aiSuggestion,
  lastWorkoutLog,
}: ExerciseTrackerCardProps) {
  // Convert initial sets to a working state
  const [sets, setSets] = useState<
    {
      id: string | null;
      setNumber: number;
      weight: string;
      reps: string;
      completed: boolean;
      isSaving: boolean;
    }[]
  >(() => {
    if (initialSets.length > 0) {
      return initialSets.map((s) => ({
        id: s.id,
        setNumber: s.setNumber,
        weight: String(s.weight),
        reps: String(s.reps),
        completed: s.completed,
        isSaving: false,
      }));
    }

    // Default to matching AI suggestion sets or standard 3 sets
    const defaultSetCount = aiSuggestion?.sets || 3;
    const defaultWeight = aiSuggestion?.weight ? String(aiSuggestion.weight) : "";
    const defaultReps = aiSuggestion?.reps ? String(aiSuggestion.reps) : "";

    return Array.from({ length: defaultSetCount }, (_, i) => ({
      id: null,
      setNumber: i + 1,
      weight: defaultWeight,
      reps: defaultReps,
      completed: false,
      isSaving: false,
    }));
  });

  const [error, setError] = useState<string | null>(null);

  // Handle input change
  const handleInputChange = (index: number, field: "weight" | "reps", value: string) => {
    setSets((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value,
        completed: false, // Mark as unsaved/incomplete if they edit it
      };
      return updated;
    });
  };

  // Save specific set
  const handleSaveSet = async (index: number) => {
    const set = sets[index];
    const weightNum = parseFloat(set.weight);
    const repsNum = parseInt(set.reps, 10);

    if (isNaN(weightNum) || isNaN(repsNum) || weightNum < 0 || repsNum <= 0) {
      setError("Please enter valid weight and reps values.");
      return;
    }

    setError(null);
    setSets((prev) => {
      const updated = [...prev];
      updated[index].isSaving = true;
      return updated;
    });

    const result = await saveSetAction(
      dateString,
      exerciseId,
      set.setNumber,
      weightNum,
      repsNum,
      true
    );

    setSets((prev) => {
      const updated = [...prev];
      updated[index].isSaving = false;
      if (result.success) {
        updated[index].completed = true;
      }
      return updated;
    });

    if (result.error) {
      setError(result.error);
    }
  };

  // Add set row
  const handleAddSet = () => {
    setSets((prev) => {
      const lastSet = prev[prev.length - 1];
      const defaultWeight = lastSet ? lastSet.weight : "";
      const defaultReps = lastSet ? lastSet.reps : "";

      return [
        ...prev,
        {
          id: null,
          setNumber: prev.length + 1,
          weight: defaultWeight,
          reps: defaultReps,
          completed: false,
          isSaving: false,
        },
      ];
    });
  };

  // Delete set row
  const handleDeleteSet = async (index: number) => {
    const set = sets[index];
    if (set.id) {
      // If it exists in DB, delete it there
      setSets((prev) => {
        const updated = [...prev];
        updated[index].isSaving = true;
        return updated;
      });

      const result = await deleteSetAction(set.id, dateString);

      if (result.error) {
        setError(result.error);
        setSets((prev) => {
          const updated = [...prev];
          updated[index].isSaving = false;
          return updated;
        });
        return;
      }
    }

    // Remove from state
    setSets((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      // Re-map set numbers sequentially
      return filtered.map((s, idx) => ({
        ...s,
        setNumber: idx + 1,
      }));
    });
  };

  return (
    <div className="w-full bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 md:p-6 backdrop-blur-sm transition-all duration-300 hover:border-zinc-700/60 shadow-lg">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight">{exerciseName}</h3>
          {exerciseDescription && (
            <p className="text-xs text-zinc-400 mt-1 font-medium max-w-xl">{exerciseDescription}</p>
          )}
        </div>
        
        {/* Previous stats quick preview */}
        {lastWorkoutLog && (
          <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800/40 border border-zinc-800 text-3xs font-semibold text-zinc-300">
            <TrendingUp className="w-3.5 h-3.5 text-violet-400" />
            <div>
              <span className="text-zinc-500 font-bold block text-[9px] uppercase leading-none">Last Log ({lastWorkoutLog.dateString})</span>
              <span className="text-white mt-0.5 block leading-none">
                {lastWorkoutLog.sets.map(s => `${s.weight}kg x ${s.reps}`).join(" | ")}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* AI Suggestion Card */}
      {aiSuggestion && (
        <div className="mb-5 p-3.5 bg-gradient-to-r from-cyan-950/20 to-violet-950/15 border border-cyan-800/30 rounded-xl flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-cyan-950 border border-cyan-700/50 shrink-0 text-cyan-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-xs font-extrabold text-cyan-300">AI Target suggestion</span>
              <span className="text-3xs bg-cyan-900/40 border border-cyan-700/30 px-1.5 py-0.5 rounded-full font-bold text-cyan-200">
                {aiSuggestion.sets} Sets × {aiSuggestion.reps} Reps @ {aiSuggestion.weight}kg
              </span>
            </div>
            <p className="text-2xs text-zinc-400 mt-1 leading-normal italic font-medium">
              "{aiSuggestion.reasoning}"
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 p-2.5 rounded-lg bg-red-950/20 border border-red-800/40 text-red-200 text-xs">
          {error}
        </div>
      )}

      {/* Sets tracking grid */}
      <div className="space-y-2.5">
        {sets.map((set, index) => (
          <div
            key={index}
            className={`flex items-center gap-3 p-2 rounded-xl transition-colors duration-200 ${
              set.completed ? "bg-emerald-950/5 border border-emerald-900/10" : "bg-transparent"
            }`}
          >
            {/* Set Number badge */}
            <span className="w-8 text-xs font-bold text-zinc-500 text-center uppercase tracking-wider">
              Set {set.setNumber}
            </span>

            {/* Weight Input */}
            <div className="flex-1 flex items-center bg-zinc-950/40 border border-zinc-800/80 rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5">
              <input
                type="number"
                step="0.5"
                min="0"
                placeholder="0"
                value={set.weight}
                onChange={(e) => handleInputChange(index, "weight", e.target.value)}
                disabled={set.isSaving}
                className="w-full bg-transparent text-xs sm:text-sm focus:outline-none text-white font-bold"
              />
              <span className="text-[10px] sm:text-3xs font-extrabold text-zinc-500 tracking-wider uppercase ml-0.5 shrink-0">kg</span>
            </div>

            {/* Reps Input */}
            <div className="flex-1 flex items-center bg-zinc-950/40 border border-zinc-800/80 rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5">
              <input
                type="number"
                min="1"
                placeholder="0"
                value={set.reps}
                onChange={(e) => handleInputChange(index, "reps", e.target.value)}
                disabled={set.isSaving}
                className="w-full bg-transparent text-xs sm:text-sm focus:outline-none text-white font-bold"
              />
              <span className="text-[10px] sm:text-3xs font-extrabold text-zinc-500 tracking-wider uppercase ml-0.5 shrink-0">reps</span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleSaveSet(index)}
                disabled={set.isSaving || !set.weight || !set.reps}
                className={`p-2 rounded-xl border transition-all duration-200 cursor-pointer ${
                  set.completed
                    ? "bg-emerald-900/20 border-emerald-600/80 text-emerald-400"
                    : "bg-zinc-850 hover:bg-zinc-800 border-zinc-700/80 text-zinc-400 hover:text-zinc-200"
                }`}
                title="Save Set"
              >
                <Check className={`w-4 h-4 stroke-[3] ${set.isSaving ? "animate-pulse" : ""}`} />
              </button>
              
              <button
                type="button"
                onClick={() => handleDeleteSet(index)}
                disabled={set.isSaving}
                className="p-2 rounded-xl bg-zinc-850 hover:bg-red-950/20 border border-zinc-700/80 hover:border-red-900/40 text-zinc-500 hover:text-red-400 transition-all cursor-pointer"
                title="Delete Set"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Card footer controls */}
      <div className="mt-4 pt-4 border-t border-zinc-850 flex justify-between items-center">
        <button
          type="button"
          onClick={handleAddSet}
          className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-750 text-xs font-semibold text-zinc-300 rounded-xl transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-cyan-400" />
          Add Set
        </button>

        <span className="text-3xs text-zinc-500 font-bold uppercase tracking-wider">
          {sets.filter((s) => s.completed).length}/{sets.length} Completed
        </span>
      </div>
    </div>
  );
}
