import type {
  DietaryStyle,
  EquipmentOption,
  FastingProtocol,
  GoalType,
  ReminderWindow,
  WorkType,
} from "@/types";

export const goalOptions: { value: GoalType; label: string }[] = [
  { value: "turun-berat-badan", label: "Turun berat badan" },
  { value: "kurangi-lemak", label: "Kurangi lemak" },
  { value: "tingkatkan-stamina", label: "Tingkatkan stamina" },
  { value: "mulai-aktif", label: "Mulai aktif bergerak" },
  { value: "siap-mulai-gym", label: "Siap mulai gym" },
  { value: "jaga-berat-badan", label: "Jaga berat badan" },
];

export const workTypeOptions: { value: WorkType; label: string }[] = [
  { value: "kantoran", label: "Kantoran" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "freelance", label: "Freelance" },
  { value: "shift", label: "Shift" },
];

export const reminderWindows: { value: ReminderWindow; label: string }[] = [
  { value: "06:00-09:00", label: "Pagi" },
  { value: "09:00-12:00", label: "Menjelang siang" },
  { value: "12:00-15:00", label: "Siang" },
  { value: "15:00-18:00", label: "Sore" },
  { value: "18:00-21:00", label: "Malam" },
];

export const equipmentOptions: { value: EquipmentOption; label: string }[] = [
  { value: "no-equipment", label: "Tanpa alat" },
  { value: "home-workout", label: "Home workout" },
  { value: "resistance-bands", label: "Resistance bands" },
  { value: "dumbbells", label: "Dumbbells" },
  { value: "gym-access", label: "Akses gym" },
  { value: "treadmill-bike", label: "Treadmill / bike" },
];

export const eatingContextOptions = [
  "Rumah",
  "Kantor",
  "Warteg",
  "Restoran",
  "Delivery",
];

export const eatingChallengeOptions = [
  "Ngemil",
  "Kopi susu",
  "Gorengan",
  "Makan malam besar",
  "Lembur",
  "Stress eating",
];

export const dietaryStyleOptions: { value: DietaryStyle; label: string }[] = [
  { value: "bebas", label: "Bebas" },
  { value: "high-protein", label: "High protein" },
  { value: "low-sugar", label: "Low sugar focus" },
  { value: "vegetarian", label: "Vegetarian" },
];

export const fastingOptions: { value: FastingProtocol; label: string }[] = [
  { value: "none", label: "Tidak puasa" },
  { value: "12:12", label: "12:12" },
  { value: "14:10", label: "14:10" },
  { value: "16:8", label: "16:8" },
];

export const quickMoodOptions = [
  "Butuh gerak",
  "Lumayan fokus",
  "Agak lelah",
  "Semangat",
];
