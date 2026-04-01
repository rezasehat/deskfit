import { z } from "zod";
import { getAppRepository } from "@/db/repositories";

const progressEntrySchema = z.object({
  date: z.string().optional(),
  weightKg: z.number().min(30).max(260).optional(),
  waistCm: z.number().min(45).max(220).optional(),
  steps: z.number().int().min(0).max(50000).optional(),
  energy: z.number().int().min(1).max(5).optional(),
  sleepQuality: z.number().int().min(1).max(5).optional(),
  painLevel: z.number().int().min(1).max(5).optional(),
  sedentaryBreaksCompleted: z.number().int().min(0).max(20).optional(),
  waterMl: z.number().int().min(0).max(6000).optional(),
  workoutsCompleted: z.number().int().min(0).max(6).optional(),
  motivation: z.number().int().min(1).max(5).optional(),
  nonScaleWin: z.string().max(180).optional(),
  note: z.string().max(280).optional(),
  mood: z.string().max(120).optional(),
});

export async function upsertProgressEntryForUser(userId: string, input: unknown) {
  return getAppRepository().upsertProgressEntry(userId, progressEntrySchema.parse(input));
}
