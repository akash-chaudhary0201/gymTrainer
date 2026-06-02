import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.GEMINI_API_KEY || "";

export const genAI = API_KEY ? new GoogleGenerativeAI(API_KEY) : null;

// Use the latest standard model
export const GEMINI_MODEL = "gemini-2.5-flash";

export interface ExerciseLogHistory {
  date: string;
  workoutType: string;
  sets: {
    setNumber: number;
    weight: number;
    reps: number;
  }[];
}

export async function getGeminiProgressionSuggestion(
  exerciseName: string,
  category: string,
  history: ExerciseLogHistory[]
): Promise<{
  weight: number;
  reps: number;
  sets: number;
  reasoning: string;
} | null> {
  if (!genAI) {
    console.warn("Gemini API key is not configured. Falling back to rule-based progression.");
    return null;
  }

  try {
    const model = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `
You are a professional strength and conditioning AI coach. 
Your goal is to suggest the next workout progression (weight, reps, sets) for Akash using progressive overload principles.

Exercise: ${exerciseName} (${category} Split)

Here is Akash's performance history for this specific exercise:
${JSON.stringify(history, null, 2)}

Instructions:
1. Analyze his strength trends. If he completed all sets with high reps, suggest a slight increase in weight (usually +2.5kg/5lbs, or +1kg/2lbs for isolation exercises) and adjust reps accordingly (usually starting at 8-10 reps for the new weight).
2. If he failed to reach his target reps or reps dropped significantly, suggest maintaining the current weight and aiming to increase reps next time.
3. Suggest a realistic number of sets (typically 3 or 4).
4. Provide a very concise, encouraging, and highly specific tip (max 2 sentences) in the "reasoning" field focusing on form, tempo, or progressive overload for this specific exercise.

Respond ONLY with a JSON object in this exact format:
{
  "weight": number,
  "reps": number,
  "sets": number,
  "reasoning": string
}
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    // Parse the JSON output
    const data = JSON.parse(text);
    return {
      weight: Number(data.weight),
      reps: Number(data.reps),
      sets: Number(data.sets),
      reasoning: String(data.reasoning),
    };
  } catch (error) {
    console.error("Error generating Gemini progression suggestion:", error);
    return null;
  }
}
