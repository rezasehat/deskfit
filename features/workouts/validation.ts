import { z } from "zod";

export const startWorkoutSchema = z.object({
  title: z.string().min(2),
  date: z.string().optional(),
});

export const completeWorkoutSchema = z.object({
  durationMin: z.number().int().min(1).max(180),
  effort: z.number().int().min(1).max(10),
  painAfter: z.enum(["better", "same", "worse"]),
  title: z.string().min(2),
  exerciseIds: z.array(z.string()).min(1),
  date: z.string().optional(),
});

export const effortRatingSchema = z.object({
  sessionId: z.string().min(1),
  effort: z.number().int().min(1).max(10),
});

export const sedentaryBreakSchema = z.object({
  count: z.number().int().min(1).max(12).default(1),
  date: z.string().optional(),
});

export const dailyCheckinSchema = z.object({
  energy: z.number().int().min(1).max(5).optional(),
  painLevel: z.number().int().min(1).max(5).optional(),
  sleepQuality: z.number().int().min(1).max(5).optional(),
  motivation: z.number().int().min(1).max(5).optional(),
  mood: z.string().max(120).optional(),
  note: z.string().max(280).optional(),
  weightKg: z.number().min(30).max(260).optional(),
  waistCm: z.number().min(45).max(220).optional(),
  steps: z.number().int().min(0).max(50000).optional(),
  nonScaleWin: z.string().max(180).optional(),
  date: z.string().optional(),
});
