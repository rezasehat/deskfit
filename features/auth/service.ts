import { demoAuthSchema, demoSelectSchema, loginSchema, registerSchema } from "@/features/auth/validation";

export function validateLoginInput(input: unknown) {
  return loginSchema.parse(input);
}

export function validateRegisterInput(input: unknown) {
  return registerSchema.parse(input);
}

export function validateDemoLoginInput(input: unknown) {
  return demoAuthSchema.parse(input);
}

export function validateDemoSelectionInput(input: unknown) {
  return demoSelectSchema.parse(input);
}
