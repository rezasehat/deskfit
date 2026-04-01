import { foodItems } from "@/data/foods";
import type {
  FoodItem,
  FoodSwapSuggestion,
  GeneratedPlan,
  GoalType,
  MealLog,
  OnboardingDraft,
  ProgramWeek,
  Profile,
  ProgressEntry,
  ReviewRecommendation,
  ScoreBreakdown,
  WeeklyReview,
  WorkoutSession,
  WorkoutTrack,
} from "@/types";
import { clamp, round } from "@/lib/utils";

const FAT_LOSS_GOALS: GoalType[] = ["turun-berat-badan", "kurangi-lemak"];

const TRACK_LABELS: Record<WorkoutTrack, string> = {
  chair: "Chair dan mobilitas aman",
  "low-impact-home": "Home low impact",
  "beginner-home": "Home pemula bertahap",
  "beginner-gym": "Gym pemula berbasis mesin",
  "office-micro": "Micro-workout kantor",
};

export interface WeeklySignals {
  adherenceScore?: number;
  recoveryScore?: number;
  progressScore?: number;
  energyLevel?: number;
  sleepQuality?: number;
  postWorkoutEffort?: number;
  painWorsened?: boolean;
}

export interface MealPlanDay {
  day: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  snack: string;
}

export interface TodayWorkoutPlan {
  title: string;
  durationMin: number;
  exerciseIds: string[];
  track: WorkoutTrack;
  notes: string[];
}

export function calculateBmi(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;
  return round(weightKg / (heightM * heightM), 1);
}

function hasRedFlags(profile: Pick<OnboardingDraft, "healthFlags">) {
  return (
    profile.healthFlags.chestPain ||
    profile.healthFlags.dizzinessOrFainting ||
    profile.healthFlags.shortnessOfBreath ||
    profile.healthFlags.doctorRestriction
  );
}

function hasPainFlags(profile: Pick<OnboardingDraft, "healthFlags">) {
  return profile.healthFlags.kneePain || profile.healthFlags.backPain;
}

function getAdjustedProteinWeight(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;
  const bmi = calculateBmi(weightKg, heightCm);
  const weightAtBmi27 = 27 * heightM * heightM;

  // For higher-BMI users we avoid overly aggressive protein numbers by using
  // an adjusted bodyweight instead of the full current bodyweight.
  return bmi > 30 ? weightAtBmi27 + (weightKg - weightAtBmi27) * 0.25 : weightKg;
}

function estimateBmr(profile: OnboardingDraft) {
  const base =
    10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age;

  if (profile.sex === "pria") return base + 5;
  if (profile.sex === "wanita") return base - 161;

  return base - 78;
}

function estimateTdee(profile: OnboardingDraft, readinessScore: number) {
  const stepsFactor =
    (profile.stepsAverage ?? 0) >= 7000 ? 0.14 : (profile.stepsAverage ?? 0) >= 4000 ? 0.08 : 0.03;
  const readinessFactor =
    readinessScore >= 70 ? 0.14 : readinessScore >= 45 ? 0.08 : 0.03;
  const sittingPenalty = profile.sittingHours >= 10 ? 0.05 : profile.sittingHours >= 8 ? 0.03 : 0;
  const experienceBonus =
    profile.readiness.exerciseExperience === "routine"
      ? 0.08
      : profile.readiness.exerciseExperience === "sometimes"
        ? 0.04
        : 0;

  const activityFactor = clamp(1.2 + stepsFactor + readinessFactor + experienceBonus - sittingPenalty, 1.2, 1.58);
  return Math.round(estimateBmr(profile) * activityFactor);
}

export function readinessScore(profile: OnboardingDraft): ScoreBreakdown {
  let score = 20;
  const factors: string[] = [];

  if (profile.readiness.walkMinutes >= 20) {
    score += 20;
    factors.push("Sudah bisa jalan 20+ menit");
  } else if (profile.readiness.walkMinutes >= 10) {
    score += 14;
    factors.push("Sudah bisa jalan 10 menit");
  } else {
    factors.push("Masih perlu build toleransi jalan");
  }

  if (profile.readiness.chairStandWithoutHands) {
    score += 15;
    factors.push("Bisa berdiri dari kursi tanpa tangan");
  }

  if (profile.readiness.wallPushUp) {
    score += 10;
    factors.push("Sudah siap latihan dorong ringan");
  }

  if (profile.readiness.exerciseExperience === "routine") {
    score += 18;
    factors.push("Punya kebiasaan latihan");
  } else if (profile.readiness.exerciseExperience === "sometimes") {
    score += 10;
    factors.push("Pernah latihan beberapa kali");
  }

  if (!profile.readiness.mobilityDifficulty) {
    score += 12;
    factors.push("Mobilitas dasar cukup nyaman");
  } else {
    score -= 12;
    factors.push("Ada hambatan mobilitas");
  }

  if ((profile.stepsAverage ?? 0) >= 7000) {
    score += 12;
    factors.push("Langkah harian sudah lumayan aktif");
  } else if ((profile.stepsAverage ?? 0) >= 4000) {
    score += 6;
    factors.push("Sudah ada dasar aktivitas harian");
  }

  const normalized = clamp(score, 10, 100);

  return {
    score: normalized,
    label: normalized >= 70 ? "Siap naik bertahap" : normalized >= 45 ? "Siap dasar" : "Butuh fondasi aman",
    factors,
  };
}

export function riskScore(profile: OnboardingDraft): ScoreBreakdown {
  let score = 10;
  const factors: string[] = [];
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);

  if (hasRedFlags(profile)) {
    score += 45;
    factors.push("Ada red flag yang perlu jalur lebih aman");
  }

  if (profile.healthFlags.kneePain) {
    score += 10;
    factors.push("Nyeri lutut");
  }

  if (profile.healthFlags.backPain) {
    score += 8;
    factors.push("Nyeri punggung");
  }

  if (profile.healthFlags.hypertension) {
    score += 10;
    factors.push("Perlu pantau tekanan darah");
  }

  if (profile.healthFlags.diabetes) {
    score += 12;
    factors.push("Perlu pengaturan makan lebih hati-hati");
  }

  if (profile.healthFlags.heartHistory) {
    score += 18;
    factors.push("Ada riwayat terkait jantung");
  }

  if (profile.healthFlags.pregnancy) {
    score += 15;
    factors.push("Perlu arahan profesional sebelum progres intensitas");
  }

  if (bmi >= 35) {
    score += 16;
    factors.push("BMI tinggi, utamakan low impact");
  } else if (bmi >= 30) {
    score += 8;
    factors.push("Perlu progres yang lebih konservatif");
  }

  const normalized = clamp(score, 5, 100);
  return {
    score: normalized,
    label: normalized >= 70 ? "Risiko tinggi" : normalized >= 40 ? "Perlu perhatian" : "Risiko rendah-menengah",
    factors,
  };
}

export function adherenceScore({
  mealLogs,
  workoutSessions,
  progressEntries,
}: {
  mealLogs: MealLog[];
  workoutSessions: WorkoutSession[];
  progressEntries: ProgressEntry[];
}): ScoreBreakdown {
  const dayCount = Math.max(progressEntries.length, 1);
  const workoutCompletion = workoutSessions.length
    ? workoutSessions.filter((item) => item.completed).length / workoutSessions.length
    : 0.55;
  const mealLoggingRate = Math.min(mealLogs.length / (dayCount * 2), 1);
  const breakRate =
    progressEntries.reduce((sum, entry) => sum + Math.min(entry.sedentaryBreaksCompleted / 6, 1), 0) /
    dayCount;
  const waterRate =
    progressEntries.reduce((sum, entry) => sum + Math.min(entry.waterMl / 2200, 1), 0) / dayCount;

  const score = Math.round((workoutCompletion * 0.35 + mealLoggingRate * 0.2 + breakRate * 0.25 + waterRate * 0.2) * 100);

  return {
    score,
    label: score >= 80 ? "Konsisten" : score >= 60 ? "Sedang membangun ritme" : "Perlu dukungan ritme",
    factors: [
      `${Math.round(workoutCompletion * 100)}% sesi latihan selesai`,
      `${Math.round(mealLoggingRate * 100)}% meal logging`,
      `${Math.round(breakRate * 100)}% break target`,
      `${Math.round(waterRate * 100)}% target air`,
    ],
  };
}

export function recoveryScore({
  progressEntries,
  workoutSessions,
}: {
  progressEntries: ProgressEntry[];
  workoutSessions: WorkoutSession[];
}): ScoreBreakdown {
  const latestEntries = progressEntries.slice(-7);
  const latestSessions = workoutSessions.slice(-3);
  const avgEnergy =
    latestEntries.reduce((sum, entry) => sum + entry.energy, 0) / Math.max(latestEntries.length, 1);
  const avgSleep =
    latestEntries.reduce((sum, entry) => sum + entry.sleepQuality, 0) / Math.max(latestEntries.length, 1);
  const avgPain =
    latestEntries.reduce((sum, entry) => sum + entry.painLevel, 0) / Math.max(latestEntries.length, 1);
  const avgEffort =
    latestSessions.reduce((sum, entry) => sum + entry.effort, 0) / Math.max(latestSessions.length, 1);
  const painWorsened = latestSessions.some((item) => item.painAfter === "worse");

  const score = clamp(
    Math.round(avgEnergy * 12 + avgSleep * 11 - avgPain * 6 - avgEffort * 2 - (painWorsened ? 10 : 0)),
    15,
    100,
  );

  return {
    score,
    label: score >= 75 ? "Pulih baik" : score >= 55 ? "Cukup pulih" : "Butuh recovery lebih lembut",
    factors: [
      `Energi rata-rata ${round(avgEnergy, 1)}/5`,
      `Tidur ${round(avgSleep, 1)}/5`,
      `Nyeri ${round(avgPain, 1)}/5`,
      painWorsened ? "Ada latihan yang memperburuk nyeri" : "Nyeri masih stabil",
    ],
  };
}

export function progressScore(progressEntries: ProgressEntry[]): ScoreBreakdown {
  if (!progressEntries.length) {
    return {
      score: 50,
      label: "Baru mulai",
      factors: ["Belum ada cukup data untuk menilai progres"],
    };
  }

  const first = progressEntries[0];
  const last = progressEntries[progressEntries.length - 1];
  const weightDelta = (first.weightKg ?? 0) - (last.weightKg ?? 0);
  const waistDelta = (first.waistCm ?? 0) - (last.waistCm ?? 0);
  const stepsDelta = last.steps - first.steps;
  const consistencyWins = progressEntries.filter((item) => item.nonScaleWin).length;

  const score = clamp(
    Math.round(50 + weightDelta * 6 + waistDelta * 4 + stepsDelta / 150 + consistencyWins * 3),
    20,
    100,
  );

  return {
    score,
    label: score >= 75 ? "Progres terlihat" : score >= 55 ? "Progres bertahap" : "Perlu reset strategi",
    factors: [
      `Berat berubah ${round(weightDelta, 1)} kg`,
      `Lingkar pinggang berubah ${round(waistDelta, 1)} cm`,
      `Langkah berubah ${stepsDelta >= 0 ? "+" : ""}${stepsDelta}`,
      `${consistencyWins} kemenangan non-timbangan`,
    ],
  };
}

function chooseWorkoutTrack(profile: OnboardingDraft, readiness: number, risk: number): WorkoutTrack {
  const hasGym = profile.equipment.includes("gym-access");
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const painSensitive = hasPainFlags(profile);
  const severeObesity = bmi >= 37;
  const obesityNeedsLongerRamp = bmi >= 33 || (bmi >= 30 && readiness < 60);
  const lowBaselineCapacity =
    profile.readiness.walkMinutes <= 10 && !profile.readiness.chairStandWithoutHands;
  const gymReady =
    hasGym &&
    !hasRedFlags(profile) &&
    readiness >= 60 &&
    !profile.readiness.mobilityDifficulty &&
    !profile.healthFlags.kneePain &&
    profile.goal === "siap-mulai-gym";

  if (hasRedFlags(profile)) return "chair";
  if (severeObesity && (profile.readiness.mobilityDifficulty || lowBaselineCapacity)) {
    return "chair";
  }
  if (painSensitive || obesityNeedsLongerRamp) {
    if (gymReady && !profile.healthFlags.backPain && risk < 52) {
      return "beginner-gym";
    }
    return "low-impact-home";
  }
  if (gymReady || (hasGym && readiness >= 72 && !painSensitive && bmi < 35)) {
    return "beginner-gym";
  }
  if (profile.sittingHours >= 10 && readiness < 40) return "office-micro";
  return "beginner-home";
}

function fastingDecision(
  profile: OnboardingDraft,
  risk: number,
  adherence = 60,
): { status: GeneratedPlan["fastingStatus"]; protocol: GeneratedPlan["fastingSuggestedProtocol"]; warningMessage?: string } {
  const riskyForFasting =
    risk >= 60 ||
    profile.healthFlags.diabetes ||
    profile.healthFlags.pregnancy ||
    profile.stressLevel >= 4;

  if (riskyForFasting) {
    return {
      status: "discouraged",
      protocol: "none",
      warningMessage: "Puasa tidak diprioritaskan dulu. Fokus pada ritme makan teratur dan hidrasi.",
    };
  }

  if (profile.fastingPreference === "none") {
    return {
      status: "optional",
      protocol: FAT_LOSS_GOALS.includes(profile.goal) ? "12:12" : "none",
    };
  }

  if (profile.fastingPreference === "16:8" && adherence < 75) {
    return {
      status: "optional",
      protocol: "12:12",
      warningMessage: "16:8 tetap tersedia sebagai opt-in, tetapi lebih aman mulai dari 12:12.",
    };
  }

  return {
    status: profile.fastingPreference === "12:12" ? "recommended" : "optional",
    protocol: profile.fastingPreference,
  };
}

export function generateTwelveWeekProgram(
  profile: OnboardingDraft,
  plan: Pick<GeneratedPlan, "saferTrack" | "workoutTrack">,
  signals: WeeklySignals = {},
): ProgramWeek[] {
  const adherence = signals.adherenceScore ?? 62;
  const recovery = signals.recoveryScore ?? 65;
  const shouldHold = adherence < 55 || recovery < 55;
  const shouldRegress = Boolean(signals.painWorsened) || recovery < 45;
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const keepSaferLonger =
    plan.saferTrack ||
    profile.readiness.mobilityDifficulty ||
    bmi >= 35 ||
    hasPainFlags(profile);
  const extendGymMachineIntro =
    plan.workoutTrack === "beginner-gym" &&
    (bmi >= 32 || hasPainFlags(profile) || profile.readiness.exerciseExperience === "never");

  const weekConfig = [
    {
      weeks: [1, 2],
      phase: "Habit Foundation" as const,
      sessions: keepSaferLonger ? 1 : 2,
      movement: "Jalan 5-10 menit + 3 snack gerak",
      duration: "10-18 menit",
      focus: ["Break dari duduk", "Air minum", "Catat makan", "Latihan kursi / dinding"],
      nutrition: ["Kenali porsi", "Tambah protein praktis", "Kurangi minuman manis bertahap"],
    },
    {
      weeks: [3, 4],
      phase: "Base Activation" as const,
      sessions: keepSaferLonger ? 2 : 2,
      movement: "Jalan 10-15 menit + 4 snack gerak",
      duration: "15-22 menit",
      focus: ["Low-impact cardio", "Strength pemula 2x", "Ritme makan lebih rapi"],
      nutrition: ["Protein tiap makan utama", "Siapkan snack kantor", "12:12 bila cocok"],
    },
    {
      weeks: [5, 6],
      phase: "Capacity Build" as const,
      sessions: plan.workoutTrack === "beginner-gym" ? 3 : 2,
      movement: "Jalan 15-20 menit + target langkah baru",
      duration: "18-28 menit",
      focus: ["2-3 latihan terstruktur", "Durasi jalan naik", "Progressi sederhana"],
      nutrition: ["Meal prep ringan", "Serat lebih konsisten", "Timing camilan lebih rapi"],
    },
    {
      weeks: [7, 8],
      phase: "Progressive Overload" as const,
      sessions: 3,
      movement: "Jalan 20-25 menit + interval ringan bila siap",
      duration: "22-32 menit",
      focus: ["Tambah set / reps", "Confidence bergerak", "Pilihan makan saat kantor"],
      nutrition: ["Strategi makan di luar", "Protein saat lembur", "Air minum stabil"],
    },
    {
      weeks: [9, 10],
      phase: "Performance and Routine Stability" as const,
      sessions: 3,
      movement: "Target langkah stabil + cardio low impact",
      duration: "25-35 menit",
      focus: ["Ritme mingguan lebih stabil", "Progress home/gym", "Cardio opsional"],
      nutrition: ["Kualitas makan konsisten", "Fokus snack tinggi protein", "Jaga recovery"],
    },
    {
      weeks: [11, 12],
      phase: "Consolidation and Maintenance Transition" as const,
      sessions: 3,
      movement: "Pertahankan ritme + review kebiasaan",
      duration: "25-35 menit",
      focus: ["Konsolidasi kebiasaan", "Transisi maintenance", "Ringkasan kemenangan"],
      nutrition: ["Template makan yang berkelanjutan", "Rencana sosial / kantor", "Maintenance mindset"],
    },
  ];

  return weekConfig.flatMap((block) =>
    block.weeks.map((week) => {
      let status: ProgramWeek["status"] = "build";
      let caution: string | undefined;

      // The progression stays flat when adherence or recovery is low so users
      // are not penalized for needing more time in a phase.
      if (shouldRegress && week >= 3) {
        status = "regress";
        caution = "Turunkan volume dan kembali ke variasi yang lebih aman bila nyeri naik.";
      } else if (shouldHold && week >= 3) {
        status = "hold";
        caution = "Pertahankan fase ini sampai ritme tidur, energi, dan kepatuhan lebih stabil.";
      } else if (keepSaferLonger && week <= 6) {
        status = "hold";
        caution = "Tetap di low-impact lebih lama agar sendi, napas, dan rasa percaya diri ikut siap.";
      }

      if (plan.workoutTrack === "beginner-gym" && week <= (extendGymMachineIntro ? 6 : 4)) {
        caution = extendGymMachineIntro
          ? "Mulai dari treadmill/bike dan mesin lebih lama dulu. Beban bebas belum jadi prioritas."
          : "Fokus pada mesin dan teknik dasar sebelum progres ke beban bebas.";
      }

      return {
        week,
        phase: block.phase,
        focus: block.focus,
        nutritionFocus: block.nutrition,
        movementTarget: block.movement,
        workoutSessions: status === "regress" ? Math.max(1, block.sessions - 1) : block.sessions,
        estimatedWorkoutMinutes: block.duration,
        status,
        caution,
      };
    }),
  );
}

export function generatePlan(profile: OnboardingDraft, signals: WeeklySignals = {}): GeneratedPlan {
  const readiness = readinessScore(profile);
  const risk = riskScore(profile);
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const tdee = estimateTdee(profile, readiness.score);
  const needsConsistencyFirst = risk.score >= 60 || (signals.adherenceScore ?? 60) < 55;
  const obesityNeedsLongerRamp = bmi >= 33;
  const calorieFloor =
    profile.sex === "pria"
      ? obesityNeedsLongerRamp || risk.score >= 60
        ? 1600
        : 1500
      : obesityNeedsLongerRamp || risk.score >= 60
        ? 1400
        : 1300;
  const lossDeficit = needsConsistencyFirst ? 140 : risk.score >= 40 ? 200 : 280;
  const strongerDeficit = needsConsistencyFirst ? 220 : risk.score >= 40 ? 280 : 380;
  const isFatLossGoal = FAT_LOSS_GOALS.includes(profile.goal);
  const lower = isFatLossGoal ? Math.max(calorieFloor, tdee - strongerDeficit) : Math.max(calorieFloor, tdee - 120);
  const upper = isFatLossGoal ? Math.max(lower + 100, tdee - lossDeficit) : tdee + 80;
  const adjustedWeight = getAdjustedProteinWeight(profile.weightKg, profile.heightCm);
  const proteinLower = Math.round(adjustedWeight * (isFatLossGoal ? 1.35 : 1.2));
  const proteinUpper = Math.round(adjustedWeight * (isFatLossGoal ? 1.65 : 1.45));
  const hydrationTargetMl = Math.round(
    clamp(
      profile.weightKg * (bmi >= 33 ? 31 : 33) + (profile.fastingPreference !== "none" ? 250 : 0),
      2000,
      4200,
    ),
  );
  const reminderFrequencyMinutes = profile.sittingHours >= 10 ? 45 : profile.sittingHours > 8 ? 55 : 65;
  const workoutTrack = chooseWorkoutTrack(profile, readiness.score, risk.score);
  const fasting = fastingDecision(profile, risk.score, signals.adherenceScore);
  const stepRamp = obesityNeedsLongerRamp ? 700 : readiness.score >= 55 ? 1500 : 900;
  const dailyStepTarget = clamp(Math.round((profile.stepsAverage ?? 2500) + stepRamp), obesityNeedsLongerRamp ? 3000 : 3500, obesityNeedsLongerRamp ? 8000 : 9500);
  const movementTarget =
    reminderFrequencyMinutes <= 55
      ? "Bangun 2-5 menit tiap 45-55 menit duduk, lalu selipkan 1 jalan singkat setelah makan."
      : "Bangun 2-3 menit tiap 60-65 menit, lalu tambah 1 jalan ringan sekitar 10 menit.";
  const saferTrack = risk.score >= 60 || hasRedFlags(profile);
  const gymTransitionWarning =
    workoutTrack === "beginner-gym" && (obesityNeedsLongerRamp || hasPainFlags(profile))
      ? "Mulai dari mesin, jalan treadmill atau sepeda statis, lalu naik pelan. Tidak perlu buru-buru ke beban bebas."
      : undefined;

  const draftPlan = {
    saferTrack,
    estimatedTdee: tdee,
    calorieTargetRange: [Math.round(lower / 10) * 10, Math.round(upper / 10) * 10] as [number, number],
    proteinTargetRange: [proteinLower, proteinUpper] as [number, number],
    hydrationTargetMl,
    reminderFrequencyMinutes,
    sedentaryBreakEveryMinutes: reminderFrequencyMinutes,
    dailyMovementTarget: movementTarget,
    dailyStepTarget,
    workoutTrack,
    workoutTrackLabel: TRACK_LABELS[workoutTrack],
    fastingStatus: fasting.status,
    fastingSuggestedProtocol: fasting.protocol,
    userTrack:
      saferTrack
        ? "Jalur aman untuk mulai lagi dengan fokus nyeri, napas, break dari duduk, dan progres low-impact."
        : workoutTrack === "beginner-gym"
          ? "Jalur pemula gym yang dimulai dari mesin, kardio ringan, dan progres yang tidak dipaksakan."
          : obesityNeedsLongerRamp
            ? "Jalur low-impact bertahap untuk membangun toleransi gerak, stamina, dan rasa aman di tubuh."
            : "Jalur pemula aktif dengan fokus konsistensi, kebiasaan makan, dan latihan sederhana.",
    warningMessage:
      fasting.warningMessage ??
      (saferTrack
        ? "Bila muncul nyeri dada, pusing hebat, atau sesak berat, hentikan latihan dan konsultasikan ke profesional kesehatan."
        : gymTransitionWarning),
    dailyTargets: [
      {
        label: "Kalori",
        target: `${Math.round(lower / 10) * 10}-${Math.round(upper / 10) * 10} kkal`,
        helper: needsConsistencyFirst
          ? "Defisit dijaga ringan dulu supaya ritme Anda lebih stabil."
          : "Estimasi konservatif agar progres terasa lebih aman dijalani.",
      },
      {
        label: "Protein",
        target: `${proteinLower}-${proteinUpper} g`,
        helper: "Bagi ke 3-4 waktu makan agar target terasa lebih mungkin dicapai.",
      },
      {
        label: "Air",
        target: `${Math.round(hydrationTargetMl / 250)} gelas`,
        helper: "Tambah 1 gelas jika cuaca panas atau banyak keringat.",
      },
      {
        label: "Gerak",
        target: `${dailyStepTarget.toLocaleString("id-ID")} langkah`,
        helper: "Naik bertahap, tidak harus sekaligus.",
      },
    ],
    weekPreview: [] as ProgramWeek[],
  };

  return {
    ...draftPlan,
    weekPreview: generateTwelveWeekProgram(profile, draftPlan, signals),
  };
}

export function getMealTotals(foodIds: string[]) {
  return foodIds.reduce(
    (totals, foodId) => {
      const food = foodItems.find((item) => item.id === foodId);
      if (!food) return totals;
      return {
        totalKcal: totals.totalKcal + food.kcal,
        totalProtein: totals.totalProtein + food.protein,
        totalFiber: totals.totalFiber + food.fiber,
      };
    },
    { totalKcal: 0, totalProtein: 0, totalFiber: 0 },
  );
}

export function getSwapSuggestions(selectedFoodIds: string[]): FoodItem[] {
  const swaps = new Set<string>();
  selectedFoodIds.forEach((foodId) => {
    const item = foodItems.find((food) => food.id === foodId);
    item?.swapSuggestions.forEach((swap) => swaps.add(swap));
  });
  return Array.from(swaps)
    .map((swapId) => foodItems.find((food) => food.id === swapId))
    .filter(Boolean) as FoodItem[];
}

export function buildFoodSwapSuggestions(selectedFoodIds: string[]): FoodSwapSuggestion[] {
  const suggestionMap: Record<string, FoodSwapSuggestion> = {
    "kopi-susu": {
      id: "swap-kopi-susu",
      title: "Tetap bisa ngopi tanpa terasa 'diet banget'",
      swapLabel: "Pesan kopi susu ukuran kecil atau gula setengah, lalu tambah air putih.",
      reason: "Kalori cair sering terasa kecil, padahal cepat menumpuk ketika jadi kebiasaan harian.",
      coachNote: "Kalau belum siap lepas kopi susu, cukup mulai dari pengurangan ukuran atau gula.",
    },
    "ayam-geprek": {
      id: "swap-ayam-geprek",
      title: "Masih dapat ayam dan sambal, tapi lebih ringan",
      swapLabel: "Coba ayam bakar, sambal terpisah, dan nasi secukupnya.",
      reason: "Protein tetap aman, tapi minyak tambahan dan tepung gorengnya bisa berkurang.",
      coachNote: "Langkah kecil seperti ini lebih mudah dipertahankan daripada langsung menghindari total.",
    },
    "nasi-padang": {
      id: "swap-nasi-padang",
      title: "Versi lebih kalem saat makan Padang",
      swapLabel: "Ambil nasi setengah, pilih ayam bakar atau ikan, lalu tambah daun singkong atau sayur.",
      reason: "Porsi nasi dan kuah santan biasanya yang paling cepat menaikkan total kalori.",
      coachNote: "Anda tetap bisa makan Padang, cukup atur susunan piringnya.",
    },
    "gorengan": {
      id: "swap-gorengan",
      title: "Saat pengin ngemil gurih",
      swapLabel: "Batasi jadi 1 buah, lalu tambahkan yogurt, pisang, atau telur rebus sebagai penahan lapar.",
      reason: "Masalahnya sering bukan cuma satu gorengan, tetapi karena lapar masih tertinggal setelahnya.",
      coachNote: "Targetnya bukan nol gorengan, melainkan lebih mudah berhenti di porsi yang masuk akal.",
    },
    "mie-goreng": {
      id: "swap-mie-goreng",
      title: "Kalau lagi pengin yang praktis dan hangat",
      swapLabel: "Ganti ke soto ayam atau bakso dengan tambahan telur atau tahu.",
      reason: "Lebih mudah dapat rasa kenyang dari kuah, protein, dan porsi yang tidak terlalu padat kalori.",
      coachNote: "Pilihan berkuah sering lebih ramah untuk makan malam atau saat badan lelah.",
    },
    bakso: {
      id: "swap-bakso",
      title: "Supaya bakso lebih mengenyangkan",
      swapLabel: "Tetap pilih bakso, tapi tambahkan tahu atau telur dan kurangi gorengan pendamping.",
      reason: "Protein tambah, lapar lebih tertahan, dan total kalori dari gorengan ikut turun.",
      coachNote: "Tidak selalu harus ganti menu, kadang cukup ubah komposisinya.",
    },
    "ayam-goreng": {
      id: "swap-ayam-goreng",
      title: "Masih makan lauk favorit, cuma lebih ramah progres",
      swapLabel: "Geser sebagian ke ayam bakar atau ikan bakar ketika memungkinkan.",
      reason: "Cara masak yang lebih sederhana bikin kalori lebih mudah dipantau.",
      coachNote: "Boleh tetap makan ayam goreng sesekali, yang penting bukan jadi default tiap hari.",
    },
    "teh-manis": {
      id: "swap-teh-manis",
      title: "Minuman manis paling gampang dirapikan",
      swapLabel: "Coba teh tawar, es teh less sugar, atau selingi dengan air putih dingin.",
      reason: "Minuman manis sering tidak terlalu mengenyangkan, jadi mudah lewat tanpa terasa.",
      coachNote: "Kalau bertahap, lidah biasanya ikut menyesuaikan dalam beberapa minggu.",
    },
  };

  const seen = new Set<string>();
  return selectedFoodIds.flatMap((foodId) => {
    const suggestion = suggestionMap[foodId];
    if (!suggestion || seen.has(suggestion.id)) return [];
    seen.add(suggestion.id);
    return [suggestion];
  });
}

export function buildWeeklyMealPlan(profile: OnboardingDraft): MealPlanDay[] {
  const proteinBias = profile.eatingPattern.dietaryStyle === "high-protein";
  const sugarAware = profile.eatingPattern.dietaryStyle === "low-sugar";

  return [
    {
      day: "Senin",
      breakfast: proteinBias ? "Oatmeal + yogurt + pisang" : "Roti gandum + telur + teh tawar",
      lunch: "Nasi merah + ayam bakar + sayur",
      dinner: sugarAware ? "Soto ayam + buah" : "Gado-gado + tempe",
      snack: "Yogurt plain",
    },
    {
      day: "Selasa",
      breakfast: "Roti gandum + telur + apel",
      lunch: "Pecel + tahu/tempe",
      dinner: "Ikan bakar + tumis sayur",
      snack: "Pisang",
    },
    {
      day: "Rabu",
      breakfast: "Oatmeal + whey placeholder",
      lunch: "Soto ayam + nasi secukupnya",
      dinner: "Tempe + tahu + sayur bening",
      snack: "Apel",
    },
    {
      day: "Kamis",
      breakfast: "Yogurt + pisang + oats",
      lunch: "Ayam bakar + nasi putih + lalapan",
      dinner: "Gado-gado",
      snack: "Telur rebus",
    },
    {
      day: "Jumat",
      breakfast: "Roti gandum + omelet sederhana",
      lunch: "Ikan bakar + nasi merah",
      dinner: "Bakso + tambahan tahu",
      snack: "Yogurt plain",
    },
    {
      day: "Sabtu",
      breakfast: "Oatmeal + apel",
      lunch: "Nasi Padang versi hemat: nasi setengah + ayam bakar + sayur",
      dinner: "Pecel + tempe",
      snack: "Pisang",
    },
    {
      day: "Minggu",
      breakfast: "Telur + roti gandum + buah",
      lunch: "Sate ayam + lontong secukupnya + lalapan",
      dinner: "Soto ayam ringan",
      snack: "Apel / yogurt",
    },
  ];
}

export function getTodayWorkoutPlan(profile: Profile): TodayWorkoutPlan {
  const track = profile.generatedPlan.workoutTrack;
  const kneePain = profile.healthFlags.kneePain;
  const backPain = profile.healthFlags.backPain;

  if (track === "chair") {
    return {
      title: "Reset kursi dan mobilitas",
      durationMin: 12,
      track,
      exerciseIds: ["desk-neck-stretch", "seated-march", "sit-to-stand", "mobility-cool-down"],
      notes: ["Fokus ke gerak aman", "Boleh dibagi dua sesi pendek", "Hentikan bila gejala memburuk"],
    };
  }

  if (track === "low-impact-home") {
    return {
      title: "Home low impact pemula",
      durationMin: 18,
      track,
      exerciseIds: kneePain
        ? ["seated-march", "march-in-place", "wall-push-up", "glute-bridge", "mobility-cool-down"]
        : ["step-touch", "march-in-place", "sit-to-stand", "wall-push-up", "glute-bridge"],
      notes: [
        "Pilih tempo yang masih nyaman diajak bicara",
        kneePain ? "Kurangi jangkauan lutut dan utamakan kontrol." : "Utamakan kualitas gerak daripada cepat.",
      ],
    };
  }

  if (track === "beginner-gym") {
    return {
      title: "Dasar gym berbasis mesin",
      durationMin: 28,
      track,
      exerciseIds: [
        backPain || kneePain ? "stationary-bike" : "treadmill-walk",
        "leg-press-light",
        "seated-row-machine",
        "chest-press-machine",
        "lat-pulldown-machine",
        "mobility-cool-down",
      ],
      notes: [
        "Mulai dari beban ringan",
        "Sisakan 2-3 repetisi cadangan tiap set",
        backPain || kneePain ? "Pilih mesin dan kardio yang lebih ramah sendi lebih dulu." : "Fokus ke ritme dan teknik, bukan beban besar.",
      ],
    };
  }

  if (track === "office-micro") {
    return {
      title: "Micro-workout kantor",
      durationMin: 10,
      track,
      exerciseIds: ["desk-neck-stretch", "seated-march", "sit-to-stand", "wall-push-up"],
      notes: ["Ideal dikerjakan saat jam kerja", "Boleh 2 ronde singkat"],
    };
  }

  return {
    title: "Home pemula bertahap",
    durationMin: 22,
    track,
    exerciseIds: [
      "march-in-place",
      "bodyweight-box-squat",
      "wall-push-up",
      "glute-bridge",
      "band-row",
      "mobility-cool-down",
    ],
    notes: ["Naikkan repetisi perlahan", "Jaga napas tetap stabil"],
  };
}

export function buildWeeklyReview(profile: Profile, state: {
  mealLogs: MealLog[];
  workoutSessions: WorkoutSession[];
  progressEntries: ProgressEntry[];
}): WeeklyReview {
  const adherence = adherenceScore(state);
  const recovery = recoveryScore(state);
  const progress = progressScore(state.progressEntries);
  const entries = state.progressEntries;
  const first = entries[0];
  const last = entries[entries.length - 1];
  const weightChange = round((last?.weightKg ?? profile.weightKg) - (first?.weightKg ?? profile.weightKg), 1);
  const waistChange = round((last?.waistCm ?? profile.waistCm ?? 0) - (first?.waistCm ?? profile.waistCm ?? 0), 1);
  const proteinAverage =
    state.mealLogs.reduce((sum, item) => sum + item.totalProtein, 0) / Math.max(entries.length, 1);
  const worseningPain = state.workoutSessions.some((item) => item.painAfter === "worse");
  const recommendations: ReviewRecommendation[] = [];
  const changeReasons: string[] = [];
  const signalSummary = [
    adherence.factors[0],
    recovery.factors[0],
    progress.factors[2],
  ].filter(Boolean);
  let nextWeekStatus: WeeklyReview["nextWeekStatus"] = "build";
  let nextWeekFocus = "Lanjutkan struktur yang sekarang sambil menjaga pola makan, break duduk, dan recovery tetap rapi.";

  if (worseningPain || recovery.score < 50) {
    recommendations.push("reduce-intensity", "switch-lower-impact");
    nextWeekStatus = "regress";
    nextWeekFocus = "Minggu depan volume diturunkan dulu dan variasi low-impact diprioritaskan.";
    changeReasons.push(
      worseningPain
        ? "Ada sesi latihan yang membuat nyeri terasa memburuk."
        : `Recovery turun ke ${recovery.score}/100 sehingga tubuh butuh ruang pulih lebih banyak.`,
    );
  }
  if (adherence.score < 60) {
    recommendations.push("increase-walking");
    if (nextWeekStatus !== "regress") {
      nextWeekStatus = "hold";
      nextWeekFocus = "Progres ditahan dulu. Fokus utama bergeser ke langkah harian, break duduk, dan ritme yang lebih mudah diulang.";
    }
    changeReasons.push(`Konsistensi minggu ini masih di ${adherence.score}/100, jadi plan belum perlu dinaikkan.`);
  }
  if (proteinAverage < profile.generatedPlan.proteinTargetRange[0] * 0.7) {
    recommendations.push("increase-protein-focus");
    changeReasons.push(
      `Rata-rata protein harian masih sekitar ${Math.round(proteinAverage)} g, cukup jauh dari target dasar ${profile.generatedPlan.proteinTargetRange[0]} g.`,
    );
  }
  if (!worseningPain && adherence.score >= 80 && recovery.score >= 70 && progress.score >= 70) {
    recommendations.push("unlock-next-progression");
    nextWeekStatus = "build";
    nextWeekFocus = "Plan boleh naik tipis karena ritme, recovery, dan progres terlihat cukup stabil.";
    changeReasons.push(
      `Konsistensi ${adherence.score}/100 dan recovery ${recovery.score}/100 menunjukkan tubuh cukup siap untuk progresi kecil.`,
    );
  }
  if (!recommendations.length) {
    recommendations.push("stay-the-course");
    nextWeekStatus = "hold";
    nextWeekFocus = "Tidak ada perubahan besar. Coach mempertahankan plan agar ritme Anda makin mantap lebih dulu.";
    changeReasons.push("Sinyal minggu ini cukup stabil, jadi perubahan besar belum diperlukan.");
  }

  const coachMessage =
    recommendations.includes("switch-lower-impact")
      ? "Tubuh Anda memberi sinyal untuk menurunkan beban dulu. Itu bukan mundur, justru langkah cerdas agar tetap konsisten."
      : recommendations.includes("unlock-next-progression")
        ? "Konsistensi Anda kuat minggu ini. Kita bisa naik satu tingkat secara bertahap tanpa buru-buru."
        : recommendations.includes("increase-protein-focus")
          ? "Latihan sudah bergerak, sekarang dorong pemulihan dengan protein yang lebih rapi di makan utama."
          : "Minggu ini fondasinya sudah terbentuk. Lanjutkan ritme yang terasa realistis dan ramah tubuh.";

  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - 6);

  return {
    id: `review-${profile.id}-${today.toISOString().slice(0, 10)}`,
    userId: profile.id,
    startDate: startDate.toISOString().slice(0, 10),
    endDate: today.toISOString().slice(0, 10),
    adherenceScore: adherence.score,
    progressScore: progress.score,
    recoveryScore: recovery.score,
    weightChange,
    waistChange,
    recommendations,
    coachMessage,
    changeReasons,
    signalSummary,
    nextWeekStatus,
    nextWeekFocus,
  };
}
