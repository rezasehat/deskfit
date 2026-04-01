import { getAppRepository } from "@/db/repositories";
import {
  completeWorkoutSchema,
  dailyCheckinSchema,
  effortRatingSchema,
  sedentaryBreakSchema,
  startWorkoutSchema,
} from "@/features/workouts/validation";

export async function markWorkoutStartedForUser(userId: string, input: unknown) {
  return getAppRepository().markWorkoutStarted(userId, startWorkoutSchema.parse(input));
}

export async function markWorkoutCompletedForUser(userId: string, input: unknown) {
  return getAppRepository().markWorkoutCompleted(
    userId,
    completeWorkoutSchema.parse(input),
  );
}

export async function rateWorkoutEffortForUser(userId: string, input: unknown) {
  const payload = effortRatingSchema.parse(input);
  return getAppRepository().rateWorkoutEffort(userId, payload.sessionId, payload.effort);
}

export async function logSedentaryBreakForUser(userId: string, input: unknown) {
  const payload = sedentaryBreakSchema.parse(input);
  return getAppRepository().logSedentaryBreak(userId, payload.count, payload.date);
}

export async function submitDailyCheckinForUser(userId: string, input: unknown) {
  return getAppRepository().submitDailyCheckin(
    userId,
    dailyCheckinSchema.parse(input),
  );
}
