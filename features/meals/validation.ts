import { z } from "zod";

export const mealLogSchema = z.object({
  mealType: z.enum(["sarapan", "makan-siang", "makan-malam", "snack"]),
  foodIds: z.array(z.string()).min(1, "Pilih minimal satu makanan."),
  note: z.string().max(280).optional(),
  mealPhotoAssetId: z.string().uuid().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  date: z.string().optional(),
});

export const mealLogUpdateSchema = mealLogSchema.partial();

export const hydrationLogSchema = z.object({
  amountMl: z.number().int().min(100).max(2000),
  date: z.string().optional(),
});
