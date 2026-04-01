import "dotenv/config";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { foodItems } from "@/data/foods";
import { exerciseLibrary } from "@/data/exercises";
import { exerciseLibraryTable, foodItemsTable } from "@/db/schema";

async function seed() {
  const connectionString =
    process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL_DIRECT or DATABASE_URL is required to run the seed.");
  }

  const db = drizzle(neon(connectionString));

  for (const item of foodItems) {
    await db
      .insert(foodItemsTable)
      .values({
        id: item.id,
        name: item.name,
        portion: item.portion,
        kcal: item.kcal,
        protein: item.protein.toString(),
        fiber: item.fiber.toString(),
        category: item.category,
        tags: item.tags,
        swapSuggestions: item.swapSuggestions,
      })
      .onConflictDoUpdate({
        target: foodItemsTable.id,
        set: {
          name: item.name,
          portion: item.portion,
          kcal: item.kcal,
          protein: item.protein.toString(),
          fiber: item.fiber.toString(),
          category: item.category,
          tags: item.tags,
          swapSuggestions: item.swapSuggestions,
        },
      });
  }

  for (const exercise of exerciseLibrary) {
    await db
      .insert(exerciseLibraryTable)
      .values({
        id: exercise.id,
        name: exercise.name,
        category: exercise.category,
        location: exercise.location,
        beginnerLevel: exercise.beginnerLevel,
        obesitySafe: exercise.obesitySafe,
        kneeFriendly: exercise.kneeFriendly,
        backFriendly: exercise.backFriendly,
        duration: exercise.duration,
        sets: exercise.sets,
        reps: exercise.reps,
        instructions: exercise.instructions,
        regressionOption: exercise.regressionOption,
        progressionOption: exercise.progressionOption,
      })
      .onConflictDoUpdate({
        target: exerciseLibraryTable.id,
        set: {
          name: exercise.name,
          category: exercise.category,
          location: exercise.location,
          beginnerLevel: exercise.beginnerLevel,
          obesitySafe: exercise.obesitySafe,
          kneeFriendly: exercise.kneeFriendly,
          backFriendly: exercise.backFriendly,
          duration: exercise.duration,
          sets: exercise.sets,
          reps: exercise.reps,
          instructions: exercise.instructions,
          regressionOption: exercise.regressionOption,
          progressionOption: exercise.progressionOption,
        },
      });
  }

  console.log("DeskFit Coach seed completed.");
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
