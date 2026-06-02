"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getGeminiProgressionSuggestion, ExerciseLogHistory } from "@/lib/gemini";
import { revalidatePath } from "next/cache";

/**
 * Saves a single set log. Creates the WorkoutLog parent if it doesn't exist yet.
 */
export async function saveSetAction(
  dateString: string,
  exerciseId: string,
  setNumber: number,
  weight: number,
  reps: number,
  completed: boolean
) {
  const session = await getSession();
  if (!session) {
    return { error: "You must be logged in to track workouts." };
  }

  const userId = session.userId;

  try {
    // 1. Get or create WorkoutLog for this user, exercise, and date
    let workoutLog = await db.workoutLog.findUnique({
      where: {
        userId_exerciseId_dateString: {
          userId,
          exerciseId,
          dateString,
        },
      },
    });

    if (!workoutLog) {
      workoutLog = await db.workoutLog.create({
        data: {
          userId,
          exerciseId,
          dateString,
        },
      });
    }

    // 2. Check if a set log with this setNumber already exists for this workout log
    const existingSet = await db.setLog.findFirst({
      where: {
        workoutLogId: workoutLog.id,
        setNumber,
      },
    });

    if (existingSet) {
      // Update
      await db.setLog.update({
        where: { id: existingSet.id },
        data: {
          weight,
          reps,
          completed,
        },
      });
    } else {
      // Create new set
      await db.setLog.create({
        data: {
          workoutLogId: workoutLog.id,
          setNumber,
          weight,
          reps,
          completed,
        },
      });
    }

    // 3. Trigger background calculation of next AI/algorithmic suggestion
    await recalculateAiSuggestion(userId, exerciseId, dateString);

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Error saving set log:", error);
    return { error: "Failed to save set log. Please try again." };
  }
}

/**
 * Deletes a set log by its ID.
 */
export async function deleteSetAction(setId: string, dateString: string) {
  const session = await getSession();
  if (!session) {
    return { error: "Unauthorized" };
  }

  try {
    const setLog = await db.setLog.findUnique({
      where: { id: setId },
      include: { workoutLog: true }
    });

    if (!setLog || setLog.workoutLog.userId !== session.userId) {
      return { error: "Set log not found or unauthorized." };
    }

    const workoutLogId = setLog.workoutLogId;
    const exerciseId = setLog.workoutLog.exerciseId;

    await db.setLog.delete({
      where: { id: setId }
    });

    // Clean up parent WorkoutLog if it has no sets left
    const remainingSets = await db.setLog.count({
      where: { workoutLogId }
    });

    if (remainingSets === 0) {
      await db.workoutLog.delete({
        where: { id: workoutLogId }
      });
    } else {
      // Recalculate if there are still sets remaining
      await recalculateAiSuggestion(session.userId, exerciseId, dateString);
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Error deleting set log:", error);
    return { error: "Failed to delete set. Please try again." };
  }
}

/**
 * Automatically calculates and saves the next weight progression recommendation.
 */
export async function recalculateAiSuggestion(
  userId: string,
  exerciseId: string,
  todayDateString: string
) {
  try {
    const exercise = await db.exercise.findUnique({
      where: { id: exerciseId }
    });
    if (!exercise) return;

    // 1. Find the NEXT date this exercise is scheduled in the 3-month plan
    const futurePlans = await db.workoutDayPlan.findMany({
      where: { dateString: { gt: todayDateString } },
      orderBy: { dateString: "asc" }
    });

    const nextPlan = futurePlans.find(plan => {
      const exercises = plan.exercises as string[];
      return exercises.includes(exerciseId);
    });

    const suggestedDate = nextPlan ? nextPlan.dateString : "next";

    // 2. Fetch log history of this exercise to feed into Gemini or fallback rules
    const historyLogs = await db.workoutLog.findMany({
      where: { userId, exerciseId },
      include: { sets: { orderBy: { setNumber: "asc" } } },
      orderBy: { dateString: "desc" },
      take: 5
    });

    const history: ExerciseLogHistory[] = historyLogs.map(log => ({
      date: log.dateString,
      workoutType: exercise.category,
      sets: log.sets.map(s => ({
        setNumber: s.setNumber,
        weight: s.weight,
        reps: s.reps
      }))
    }));

    let recommendation: {
      weight: number;
      reps: number;
      sets: number;
      reasoning: string;
    } | null = null;

    // 3. Try to get recommendation from Gemini AI
    if (history.length > 0) {
      recommendation = await getGeminiProgressionSuggestion(
        exercise.name,
        exercise.category,
        history
      );
    }

    // 4. Fallback Rule-Based progression if Gemini is disabled or failed
    if (!recommendation) {
      recommendation = calculateFallbackProgression(exercise.name, history);
    }

    // 5. Save the recommendation in the DB for the next workout date
    await db.aiSuggestion.upsert({
      where: {
        userId_exerciseId_suggestedDate: {
          userId,
          exerciseId,
          suggestedDate
        }
      },
      update: {
        weight: recommendation.weight,
        reps: recommendation.reps,
        sets: recommendation.sets,
        reasoning: recommendation.reasoning,
      },
      create: {
        userId,
        exerciseId,
        suggestedDate,
        weight: recommendation.weight,
        reps: recommendation.reps,
        sets: recommendation.sets,
        reasoning: recommendation.reasoning,
      }
    });

  } catch (error) {
    console.error("Error calculating workout progression suggestion:", error);
  }
}

/**
 * Algorithmic progressive overload fallback.
 */
function calculateFallbackProgression(
  exerciseName: string,
  history: ExerciseLogHistory[]
): { weight: number; reps: number; sets: number; reasoning: string } {
  // If no history exists, provide default recommendations
  if (history.length === 0) {
    let defaultWeight = 10; // default for curls, lateral raises, pushdowns
    let defaultReps = 12;
    let defaultSets = 3;

    const lowerName = exerciseName.toLowerCase();
    if (lowerName.includes("squat")) {
      defaultWeight = 30;
      defaultReps = 10;
    } else if (lowerName.includes("bench press") || lowerName.includes("barbell row")) {
      defaultWeight = 20;
      defaultReps = 10;
    } else if (lowerName.includes("shoulder press") || lowerName.includes("lat pulldown")) {
      defaultWeight = 15;
      defaultReps = 10;
    } else if (lowerName.includes("deadlift")) {
      defaultWeight = 40;
      defaultReps = 8;
    } else if (lowerName.includes("plank")) {
      defaultWeight = 0; // Bodyweight
      defaultReps = 60;  // 60 seconds
    }

    return {
      weight: defaultWeight,
      reps: defaultReps,
      sets: defaultSets,
      reasoning: `No log history found. AI suggests starting at a conservative ${defaultWeight > 0 ? `${defaultWeight}kg` : "bodyweight"} to focus on learning correct form and tempo.`
    };
  }

  // Look at the most recent completed log
  const latestLog = history[0];
  const completedSets = latestLog.sets;

  if (completedSets.length === 0) {
    return {
      weight: 10,
      reps: 10,
      sets: 3,
      reasoning: "Start with a light weight to gauge strength levels and build consistency."
    };
  }

  // Calculate average performance
  const avgWeight = completedSets.reduce((sum, s) => sum + s.weight, 0) / completedSets.length;
  const minReps = Math.min(...completedSets.map(s => s.reps));
  const maxReps = Math.max(...completedSets.map(s => s.reps));

  let nextWeight = avgWeight;
  let nextReps = 10;
  let nextSets = completedSets.length;
  let reasoning = "";

  const isPlank = exerciseName.toLowerCase().includes("plank");

  if (isPlank) {
    const maxPlankTime = Math.max(...completedSets.map(s => s.reps));
    nextWeight = 0;
    nextReps = maxPlankTime + 10; // increase plank hold by 10s
    nextSets = completedSets.length;
    reasoning = `You held a plank for ${maxPlankTime} seconds last session. AI recommends aiming for ${nextReps} seconds today to boost core endurance.`;
  } else {
    // Standard progression: if user completed at least 3 sets and all sets had >= 10 reps
    if (completedSets.length >= 3 && minReps >= 10) {
      // Progressive overload: increase weight by 2.5kg, drop reps target to 8
      nextWeight = avgWeight + 2.5;
      nextReps = 8;
      reasoning = `Progressive Overload: You hit ${minReps} or more reps on all sets at ${avgWeight}kg! Try increasing the weight by 2.5kg to ${nextWeight}kg and aim for 8 reps per set.`;
    } else if (completedSets.length >= 3 && minReps < 8) {
      // If they struggled (hit less than 8 reps on any set), keep weight but aim to build up reps
      nextWeight = avgWeight;
      nextReps = 10;
      reasoning = `Strength adaptation: You completed some sets with under 8 reps. Keep the weight at ${nextWeight}kg and focus on clean reps, aiming for 10 per set before increasing weight.`;
    } else {
      // Maintain weight, push for 10-12 reps
      nextWeight = avgWeight;
      nextReps = 12;
      reasoning = `Repetition density: You are lifting ${nextWeight}kg. Focus on hitting a consistent 12 reps on all sets before making the jump in weight.`;
    }
  }

  return {
    weight: Math.round(nextWeight * 10) / 10, // Round to 1 decimal place
    reps: nextReps,
    sets: nextSets,
    reasoning
  };
}
