import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import bcrypt from "bcryptjs";

let connectionString = `${process.env.DATABASE_URL}`;
if (connectionString.includes("sslmode=require")) {
  connectionString = connectionString.replace("sslmode=require", "sslmode=verify-full");
}
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding started...");

  // 1. Create Akash user
  const hashedPassword = await bcrypt.hash("1234", 10);
  const user = await prisma.user.upsert({
    where: { email: "akash@gmail.com" },
    update: { password: hashedPassword, name: "Akash" },
    create: {
      email: "akash@gmail.com",
      password: hashedPassword,
      name: "Akash",
    },
  });
  console.log(`User seeded: ${user.email}`);

  // 2. Define Exercises
  const exercisesData = [
    // Mix
    { name: "Dumbbell Goblet Squats", category: "Mix", description: "Hold dumbbell at chest height and perform squats." },
    { name: "Lat Pulldowns", category: "Mix", description: "Pull bar down to upper chest to build back width." },
    { name: "Dumbbell Bench Press", category: "Mix", description: "Press dumbbells flat on bench for chest growth." },
    { name: "Dumbbell Shoulder Press", category: "Mix", description: "Seated press targeting shoulders." },
    { name: "Dumbbell Bicep Curls", category: "Mix", description: "Classic dumbbell bicep isolation." },
    { name: "Tricep Pushdowns", category: "Mix", description: "Cable pushdown for triceps." },

    // Push
    { name: "Flat Barbell Bench Press", category: "Push", description: "Barbell chest press targeting the chest, front delts, and triceps." },
    { name: "Incline Dumbbell Press", category: "Push", description: "Dumbbell incline press targeting the upper chest." },
    { name: "Overhead Shoulder Press", category: "Push", description: "Standing/Seated barbell press targeting front delts and shoulders." },
    { name: "Lateral Raises", category: "Push", description: "Dumbbell side raises for lateral shoulder caps." },

    // Pull
    { name: "Barbell Rows", category: "Pull", description: "Bent-over barbell row for lat and mid-back thickness." },
    { name: "Seated Cable Rows", category: "Pull", description: "Cable row targeting the latissimus dorsi and rhomboids." },
    { name: "Face Pulls", category: "Pull", description: "Cable pulls targeting rear delts and rotator cuffs." },
    { name: "Bicep Hammer Curls", category: "Pull", description: "Dumbbell hammer curls targeting biceps and brachialis." },

    // Legs
    { name: "Barbell Back Squats", category: "Legs", description: "Full back squats for quad and glute strength." },
    { name: "Romanian Deadlifts", category: "Legs", description: "Hinge movement for hamstrings and lower back." },
    { name: "Leg Extensions", category: "Legs", description: "Machine extensions for quad isolation." },
    { name: "Lying Leg Curls", category: "Legs", description: "Machine curls for hamstring isolation." },
    { name: "Standing Calf Raises", category: "Legs", description: "Calf isolation raises." },
    { name: "Planks (Abdominal)", category: "Legs", description: "Core stability exercise." },
  ];

  const exercisesMap: Record<string, string> = {};

  for (const item of exercisesData) {
    const dbExercise = await prisma.exercise.upsert({
      where: { name: item.name },
      update: { category: item.category, description: item.description },
      create: item,
    });
    exercisesMap[dbExercise.name] = dbExercise.id;
  }
  console.log("Exercises seeded.");

  // 3. Generate 3-month daily plans: June 2, 2026 - September 2, 2026
  const startDate = new Date(2026, 5, 2); // June 2, 2026 (Month is 0-indexed, so 5 is June)
  const endDate = new Date(2026, 8, 2);   // September 2, 2026

  let currentDate = new Date(startDate);
  let count = 0;

  // Clear existing day plans to prevent duplicates
  await prisma.workoutDayPlan.deleteMany({});

  while (currentDate <= endDate) {
    // Format YYYY-MM-DD in local time
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;

    const dayOfWeek = currentDate.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

    let workoutType = "Rest";
    let planExercises: string[] = [];

    if (dayOfWeek === 0) {
      workoutType = "Rest";
      planExercises = [];
    } else {
      // First week check (June 2 to June 6, 2026)
      const week1End = new Date(2026, 5, 6);
      if (currentDate <= week1End) {
        workoutType = "Mix";
        planExercises = [
          "Dumbbell Goblet Squats",
          "Lat Pulldowns",
          "Dumbbell Bench Press",
          "Dumbbell Shoulder Press",
          "Dumbbell Bicep Curls",
          "Tricep Pushdowns"
        ];
      } else {
        // After Monday (June 8) - PPL split
        if (dayOfWeek === 1 || dayOfWeek === 4) {
          workoutType = "Push";
          planExercises = [
            "Flat Barbell Bench Press",
            "Incline Dumbbell Press",
            "Overhead Shoulder Press",
            "Lateral Raises",
            "Tricep Pushdowns"
          ];
        } else if (dayOfWeek === 2 || dayOfWeek === 5) {
          workoutType = "Pull";
          planExercises = [
            "Barbell Rows",
            "Lat Pulldowns",
            "Seated Cable Rows",
            "Face Pulls",
            "Bicep Hammer Curls",
            "Dumbbell Bicep Curls"
          ];
        } else if (dayOfWeek === 3 || dayOfWeek === 6) {
          workoutType = "Legs";
          planExercises = [
            "Barbell Back Squats",
            "Romanian Deadlifts",
            "Leg Extensions",
            "Lying Leg Curls",
            "Standing Calf Raises",
            "Planks (Abdominal)"
          ];
        }
      }
    }

    // Map exercise names to exercise IDs
    const exerciseIds = planExercises.map(name => exercisesMap[name]).filter(Boolean);

    await prisma.workoutDayPlan.create({
      data: {
        dateString,
        workoutType,
        exercises: exerciseIds,
      }
    });

    count++;
    currentDate.setDate(currentDate.getDate() + 1);
  }

  console.log(`Seeded ${count} workout day plans.`);
  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
