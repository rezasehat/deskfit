import { exerciseLibrary } from "@/data/exercises";
import {
  calculateBmi,
  generatePlan,
  generateTwelveWeekProgram,
  readinessScore,
  riskScore,
  type WeeklySignals,
} from "@/lib/coach-engine";
import type { Exercise, OnboardingDraft, ProgramWeek, WorkoutTrack } from "@/types";

export interface MaterializedWorkoutExercise {
  exerciseId: string;
  sortOrder: number;
  sets: string;
  reps: string;
  duration: string;
  instructions: string[];
  regressionOption: string;
  progressionOption: string;
}

export interface MaterializedWorkoutDay {
  weekNumber: number;
  dayNumber: number;
  title: string;
  phase: ProgramWeek["phase"];
  focus: string[];
  targetDurationMin: number;
  status: ProgramWeek["status"];
  caution?: string;
  isRecommendedToday: boolean;
  exercises: MaterializedWorkoutExercise[];
}

export interface MaterializedWorkoutProgram {
  trackName: string;
  workoutPath: WorkoutTrack;
  currentWeek: number;
  currentPhase: ProgramWeek["phase"];
  readinessScore: number;
  riskScore: number;
  safetyNotes: string[];
  nextActions: string[];
  latestAdjustment: ProgramWeek["status"];
  days: MaterializedWorkoutDay[];
}

function parseDurationMinutes(duration: string) {
  const match = duration.match(/(\d+)(?:-(\d+))?/);
  if (!match) return 12;
  if (match[2]) {
    return Math.round((Number(match[1]) + Number(match[2])) / 2);
  }
  return Number(match[1]);
}

function getExerciseById(id: string) {
  return exerciseLibrary.find((exercise) => exercise.id === id);
}

function toWorkoutExercise(exercise: Exercise, sortOrder: number): MaterializedWorkoutExercise {
  return {
    exerciseId: exercise.id,
    sortOrder,
    sets: exercise.sets,
    reps: exercise.reps,
    duration: exercise.duration,
    instructions: exercise.instructions,
    regressionOption: exercise.regressionOption,
    progressionOption: exercise.progressionOption,
  };
}

function getTrackExerciseIds(
  track: WorkoutTrack,
  equipment: OnboardingDraft["equipment"],
  week: number,
): string[] {
  const hasBands = equipment.includes("resistance-bands");
  const hasDumbbells = equipment.includes("dumbbells");

  if (track === "chair") {
    return ["desk-neck-stretch", "seated-march", "sit-to-stand", "wall-push-up", "mobility-cool-down"];
  }

  if (track === "office-micro") {
    return ["desk-neck-stretch", "seated-march", "step-touch", "march-in-place", "mobility-cool-down"];
  }

  if (track === "low-impact-home") {
    return ["march-in-place", "step-touch", "sit-to-stand", "wall-push-up", "glute-bridge", "mobility-cool-down"];
  }

  if (track === "beginner-gym") {
    return week <= 4
      ? [
          "treadmill-walk",
          "stationary-bike",
          "leg-press-light",
          "seated-row-machine",
          "chest-press-machine",
          "mobility-cool-down",
        ]
      : [
          "treadmill-walk",
          "leg-press-light",
          "seated-row-machine",
          "chest-press-machine",
          "lat-pulldown-machine",
          "mobility-cool-down",
        ];
  }

  return [
    "march-in-place",
    "step-touch",
    "sit-to-stand",
    "wall-push-up",
    hasBands ? "band-row" : hasDumbbells ? "dumbbell-deadlift-light" : "bodyweight-box-squat",
    "mobility-cool-down",
  ];
}

function buildWeeklyDays(
  profile: OnboardingDraft,
  weekConfig: ProgramWeek,
  track: WorkoutTrack,
): MaterializedWorkoutDay[] {
  const baseExerciseIds = getTrackExerciseIds(track, profile.equipment, weekConfig.week);
  const activeExercises = baseExerciseIds
    .map(getExerciseById)
    .filter(Boolean)
    .map((exercise, index) => toWorkoutExercise(exercise as Exercise, index + 1));

  const workoutDayCount = Math.max(1, weekConfig.workoutSessions);
  const dailyDuration = parseDurationMinutes(weekConfig.estimatedWorkoutMinutes);

  return Array.from({ length: workoutDayCount }, (_, index) => ({
    weekNumber: weekConfig.week,
    dayNumber: index + 1,
    title:
      track === "beginner-gym"
        ? index === 0
          ? "Gym dasar mesin"
          : index === 1
            ? "Cardio + mesin atas"
            : "Gym pemula total body"
        : track === "office-micro"
          ? `Snack gerak kantor ${index + 1}`
          : index === 0
            ? "Sesi utama"
            : index === 1
              ? "Sesi pendukung"
              : "Sesi progres ringan",
    phase: weekConfig.phase,
    focus: weekConfig.focus,
    targetDurationMin: dailyDuration,
    status: weekConfig.status,
    caution: weekConfig.caution,
    isRecommendedToday: weekConfig.week === 1 && index === 0,
    exercises: activeExercises,
  }));
}

export function materializeWorkoutProgram(
  profile: OnboardingDraft,
  signals: WeeklySignals = {},
): MaterializedWorkoutProgram {
  const plan = generatePlan(profile, signals);
  const readiness = readinessScore(profile);
  const risk = riskScore(profile);
  const programWeeks = generateTwelveWeekProgram(profile, plan, signals);
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);

  return {
    trackName:
      plan.workoutTrack === "beginner-gym"
        ? "DeskFit Gym Start 12 Minggu"
        : plan.workoutTrack === "chair"
          ? "DeskFit Safe Restart 12 Minggu"
          : "DeskFit Move Better 12 Minggu",
    workoutPath: plan.workoutTrack,
    currentWeek: 1,
    currentPhase: programWeeks[0]?.phase ?? "Habit Foundation",
    readinessScore: readiness.score,
    riskScore: risk.score,
    safetyNotes: [
      ...(plan.warningMessage ? [plan.warningMessage] : []),
      risk.score >= 60
        ? "Prioritaskan gerakan aman, jeda duduk, dan latihan berintensitas ringan."
        : "Naikkan volume hanya jika energi, nyeri, dan kualitas tidur ikut mendukung.",
      bmi >= 33
        ? "Pertahankan opsi low-impact lebih lama bila tubuh masih terasa berat atau mudah pegal."
        : "Fokus pada konsistensi sebelum mengejar variasi yang lebih sulit.",
    ],
    nextActions: [
      "Mulai dari minggu 1 dan cek ulang energi harian.",
      "Catat latihan, air minum, dan break duduk agar adaptasi plan lebih akurat.",
      plan.fastingStatus === "discouraged"
        ? "Jaga ritme makan stabil; puasa belum perlu dipaksa."
        : `Jika cocok, gunakan pola ${plan.fastingSuggestedProtocol} secara santai.`,
    ],
    latestAdjustment: programWeeks[0]?.status ?? "build",
    days: programWeeks.flatMap((week) => buildWeeklyDays(profile, week, plan.workoutTrack)),
  };
}
