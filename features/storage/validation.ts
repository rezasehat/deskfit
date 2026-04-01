import { z } from "zod";
import { validateUploadInput } from "@/lib/storage/mime";

export const mediaKindSchema = z.enum([
  "progress_photo",
  "meal_photo",
  "report_export",
  "coach_attachment",
  "avatar",
]);

export const mediaMetadataSchema = z
  .record(z.string(), z.unknown())
  .optional()
  .default({});

export const uploadRouteKindSchema = z.enum([
  "progress_photo",
  "meal_photo",
  "report_export",
  "avatar",
]);

export const storageStatusActionSchema = z.object({
  action: z.enum(["health_check", "test_upload"]).default("health_check"),
});

export const listMediaQuerySchema = z.object({
  kind: mediaKindSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(24),
});

export function validateUploadFileKind(input: {
  kind: z.infer<typeof mediaKindSchema>;
  mimeType: string;
  sizeBytes: number;
}) {
  validateUploadInput(input.kind, input.mimeType, input.sizeBytes);
}
