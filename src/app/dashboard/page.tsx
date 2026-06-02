import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import ExerciseTrackerCard from "@/app/components/ExerciseTrackerCard";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles, Smile, RefreshCw, Flame, Dumbbell } from "lucide-react";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const resolvedParams = await searchParams;
  
  // Format local current date as YYYY-MM-DD (IST, India Standard Time)
  const defaultDate = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const dateString = (resolvedParams.date as string) || defaultDate;

  // Fetch the day plan from database
  const dayPlan = await db.workoutDayPlan.findUnique({
    where: { dateString }
  });

  // Date helper functions for navigation
  const getPrevDateStr = (current: string) => {
    const d = new Date(current + "T00:00:00");
    d.setDate(d.getDate() - 1);
    return d.toLocaleDateString("en-CA");
  };

  const getNextDateStr = (current: string) => {
    const d = new Date(current + "T00:00:00");
    d.setDate(d.getDate() + 1);
    return d.toLocaleDateString("en-CA");
  };

  const readableDate = new Date(dateString + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // Calculate workout completion statistics
  let completedCount = 0;
  let totalSetsCount = 0;
  let loggedExercisesData: any[] = [];

  const isRestDay = !dayPlan || dayPlan.workoutType === "Rest";
  const workoutType = dayPlan ? dayPlan.workoutType : "Rest";

  if (!isRestDay && dayPlan) {
    const exerciseIds = dayPlan.exercises as string[];
    
    // Load Exercise schemas
    const exercises = await db.exercise.findMany({
      where: { id: { in: exerciseIds } }
    });

    // Sort to keep order
    const orderedExercises = exerciseIds
      .map(id => exercises.find(e => e.id === id))
      .filter(Boolean) as typeof exercises;

    for (const ex of orderedExercises) {
      // Get logged sets for today
      const workoutLog = await db.workoutLog.findUnique({
        where: {
          userId_exerciseId_dateString: {
            userId: user.id,
            exerciseId: ex.id,
            dateString,
          }
        },
        include: { sets: { orderBy: { setNumber: "asc" } } }
      });

      const todaySets = workoutLog ? workoutLog.sets : [];
      completedCount += todaySets.filter(s => s.completed).length;
      totalSetsCount += todaySets.length;

      // Get AI/Fallback Suggestion for this date
      const aiSuggestion = await db.aiSuggestion.findUnique({
        where: {
          userId_exerciseId_suggestedDate: {
            userId: user.id,
            exerciseId: ex.id,
            suggestedDate: dateString
          }
        }
      });

      // Fetch previous workout stats for context (last time user did this, not including today)
      const lastWorkoutLog = await db.workoutLog.findFirst({
        where: {
          userId: user.id,
          exerciseId: ex.id,
          dateString: { lt: dateString }
        },
        include: { sets: { orderBy: { setNumber: "asc" } } },
        orderBy: { dateString: "desc" }
      });

      loggedExercisesData.push({
        exercise: ex,
        todaySets,
        aiSuggestion,
        lastWorkoutLog
      });
    }
  }

  // Define dynamic quotes for rest days
  const restDayQuotes = [
    "Recovery is where the magic happens. Let your muscles rebuild stronger today.",
    "Your body needs rest just as much as it needs work. Hydrate, stretch, and prepare for tomorrow.",
    "Stretching and mobility are the keys to long-term strength. Take 15 minutes to stretch today.",
    "Consistency is built through smart recovery. Fuel your body with nutritious food today.",
  ];
  const quoteIndex = new Date(dateString + "T00:00:00").getDate() % restDayQuotes.length;
  const dailyQuote = restDayQuotes[quoteIndex];

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Date Navigation & Status Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-zinc-950/30 p-4 border border-zinc-800/60 rounded-2xl backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard?date=${getPrevDateStr(dateString)}`}
            className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-all cursor-pointer"
            title="Previous Day"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div className="text-center sm:text-left min-w-[200px]">
            <span className="text-4xs font-bold tracking-widest text-zinc-500 uppercase leading-none block">WORKOUT CALENDAR</span>
            <h2 className="text-sm font-extrabold text-white mt-1 leading-tight">{readableDate}</h2>
          </div>
          <Link
            href={`/dashboard?date=${getNextDateStr(dateString)}`}
            className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-all cursor-pointer"
            title="Next Day"
          >
            <ChevronRight className="w-5 h-5" />
          </Link>
        </div>

        {/* Workout split indicator */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-3xs font-semibold tracking-wider text-zinc-400 uppercase">Today's Split:</span>
          <div className={`px-4 py-1.5 rounded-full text-xs font-bold border tracking-wider shadow-sm uppercase ${
            workoutType === "Rest" 
              ? "bg-zinc-900/60 border-zinc-800 text-zinc-400"
              : workoutType === "Mix"
              ? "bg-cyan-950/40 border-cyan-800/80 text-cyan-300"
              : workoutType === "Push"
              ? "bg-violet-950/40 border-violet-850 text-violet-300"
              : workoutType === "Pull"
              ? "bg-emerald-950/40 border-emerald-850 text-emerald-300"
              : "bg-amber-950/40 border-amber-850 text-amber-300" // Legs
          }`}>
            {workoutType} Day
          </div>
        </div>
      </div>

      {/* Main Routine or Rest Day Display */}
      {isRestDay ? (
        <div className="relative overflow-hidden rounded-3xl bg-zinc-900/30 border border-zinc-800/60 p-8 text-center backdrop-blur-sm max-w-2xl mx-auto shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent pointer-events-none" />
          <div className="w-16 h-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-zinc-400 mb-6">
            <Smile className="w-8 h-8 text-cyan-400 animate-bounce duration-[4000ms]" />
          </div>
          <h3 className="text-2xl font-extrabold text-white tracking-tight">Active Recovery Day</h3>
          <p className="text-sm text-zinc-400 mt-2.5 max-w-md mx-auto leading-relaxed">
            There are no exercises scheduled for today. Sundays are reserved for complete rest, and midweek splits ensure you don't overtrain.
          </p>
          <div className="mt-8 p-4 bg-zinc-950/40 border border-zinc-900 rounded-2xl inline-block max-w-md">
            <span className="text-[10px] font-bold text-cyan-400 tracking-widest uppercase block mb-1">COACH AI MOTIVATION</span>
            <p className="text-xs italic text-zinc-300 leading-normal">
              "{dailyQuote}"
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Workout Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
                <Dumbbell className="w-6 h-6 text-cyan-400" />
                {workoutType} Routine
              </h1>
              <p className="text-xs text-zinc-400 mt-1">
                Enter your weights and repetitions for each set. Log sets sequentially to build your history.
              </p>
            </div>
            
            {/* Completion stats widget */}
            {totalSetsCount > 0 && (
              <div className="px-4 py-2 bg-emerald-950/20 border border-emerald-800/30 rounded-xl text-xs font-semibold text-emerald-400 flex items-center gap-2 shadow-sm shrink-0">
                <Flame className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>
                  {completedCount} sets completed today
                </span>
              </div>
            )}
          </div>

          {/* Exercise list grid */}
          <div className="grid grid-cols-1 gap-6">
            {loggedExercisesData.map(({ exercise, todaySets, aiSuggestion, lastWorkoutLog }) => (
              <ExerciseTrackerCard
                key={exercise.id}
                exerciseId={exercise.id}
                exerciseName={exercise.name}
                exerciseDescription={exercise.description}
                dateString={dateString}
                initialSets={todaySets.map((s: any) => ({
                  id: s.id,
                  setNumber: s.setNumber,
                  weight: s.weight,
                  reps: s.reps,
                  completed: s.completed,
                }))}
                aiSuggestion={aiSuggestion ? {
                  weight: aiSuggestion.weight,
                  reps: aiSuggestion.reps,
                  sets: aiSuggestion.sets,
                  reasoning: aiSuggestion.reasoning,
                } : null}
                lastWorkoutLog={lastWorkoutLog ? {
                  dateString: lastWorkoutLog.dateString,
                  sets: lastWorkoutLog.sets.map((s: any) => ({
                    setNumber: s.setNumber,
                    weight: s.weight,
                    reps: s.reps,
                  })),
                } : null}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
