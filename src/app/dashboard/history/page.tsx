import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import ProgressCharts from "@/app/components/ProgressCharts";
import { History, Calendar, Flame } from "lucide-react";

export const revalidate = 0; // Disable caching to fetch updated logs on every visit

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // 1. Fetch all completed workout logs chronologically
  const logs = await db.workoutLog.findMany({
    where: {
      userId: user.id,
      sets: {
        some: { completed: true }
      }
    },
    include: {
      exercise: true,
      sets: {
        where: { completed: true },
        orderBy: { setNumber: "asc" }
      }
    },
    orderBy: { dateString: "asc" } // Keep chronological sorting for line charts
  });

  // 2. Group logs by exercise in memory
  const groupsMap: Record<string, {
    exerciseId: string;
    exerciseName: string;
    category: string;
    dataPoints: {
      date: string;
      maxWeight: number;
      maxReps: number;
      estimated1RM: number;
      totalSets: number;
    }[];
  }> = {};

  for (const log of logs) {
    const exercise = log.exercise;
    const sets = log.sets;

    if (sets.length === 0) continue;

    // Calculate session achievements
    const maxWeight = Math.max(...sets.map(s => s.weight));
    const maxReps = Math.max(...sets.map(s => s.reps));
    
    // Epley formula for estimated 1 Rep Max
    const estimated1RM = Math.max(
      ...sets.map(s => {
        if (s.reps === 1) return s.weight;
        return s.weight * (1 + s.reps / 30);
      })
    );

    const dataPoint = {
      date: log.dateString,
      maxWeight,
      maxReps,
      estimated1RM,
      totalSets: sets.length
    };

    if (!groupsMap[exercise.id]) {
      groupsMap[exercise.id] = {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        category: exercise.category,
        dataPoints: [dataPoint]
      };
    } else {
      groupsMap[exercise.id].dataPoints.push(dataPoint);
    }
  }

  // Convert map to array and sort exercises by names
  const historyData = Object.values(groupsMap).sort((a, b) => 
    a.exerciseName.localeCompare(b.exerciseName)
  );

  // Calculate generic history stats
  const totalWorkoutsCount = logs.length;
  const totalSetsLogged = logs.reduce((sum, log) => sum + log.sets.length, 0);

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-violet-400" />
            Training History
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Review your 3-month strength gains, tracked set counts, and estimated 1-Rep Max curves.
          </p>
        </div>

        {/* Global summary count widgets */}
        {totalWorkoutsCount > 0 && (
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded-xl text-3xs font-semibold text-zinc-300 flex items-center gap-1.5 shadow-sm">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              <span>{totalWorkoutsCount} Active Days</span>
            </div>
            <div className="px-3.5 py-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded-xl text-3xs font-semibold text-zinc-300 flex items-center gap-1.5 shadow-sm">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span>{totalSetsLogged} Total Sets</span>
            </div>
          </div>
        )}
      </div>

      {/* Render Recharts Visualisations */}
      <ProgressCharts historyData={historyData} />
    </div>
  );
}
