import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Masukkan email yang valid."),
  password: z.string().min(6, "Password minimal 6 karakter.").optional(),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter."),
  email: z.email("Masukkan email yang valid."),
  password: z.string().min(6, "Password minimal 6 karakter."),
});

export const demoAuthSchema = z.object({
  email: z.email("Masukkan email yang valid."),
});

export const demoSelectSchema = z.object({
  userId: z.string().min(1, "Pilih profil demo terlebih dahulu."),
});
