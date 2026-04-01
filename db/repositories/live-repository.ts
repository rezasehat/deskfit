import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { createBlankOnboardingDraft } from "@/lib/defaults";
import {
  buildFoodSwapSuggestions,
  buildWeeklyReview,
  generatePlan,
  getMealTotals,
} from "@/lib/coach-engine";
import { materializeWorkoutProgram } from "@/lib/engine/program";
import { buildReminderPreview } from "@/services/notifications";
import { getTodayKey } from "@/lib/utils";
import { mergeDraft } from "@/db/repositories/state-helpers";
import {
  appUsers,
  coachRecommendations,
  dailyCheckins,
  fastingSettings,
  healthFlags,
  hydrationLogs,
  mealLogs,
  notificationPreferences,
  onboardingProfiles,
  progressEntries,
  reminderSettings,
  userGoals,
  weeklyReviews,
  workoutDays,
  workoutExercises,
  workoutPrograms,
  workoutSessions,
  sedentaryBreakLogs,
} from "@/db/schema";
import type {
  AppRepository,
  AuthSyncPayload,
  DailyCheckinInput,
  MealLogInput,
  WorkoutCompletionInput,
} from "@/db/repositories/types";
import type {
  AppState,
  AppUser,
  DailyCheckin,
  OnboardingDraft,
  Profile,
  ProgressEntry,
  SedentaryBreakLog,
  WeeklyReview,
  WorkoutSession,
} from "@/types";

function ensureDb() {
  const db = getDb();

  if (!db) {
    throw new Error("DATABASE_URL is required for the live repository.");
  }

  return db;
}

function toIsoString(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function toNumber(value: unknown, fallback?: number) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function toAppUser(row: typeof appUsers.$inferSelect): AppUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    avatarUrl: row.avatarUrl,
    onboardingCompleted: row.onboardingCompleted,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

function deriveName(appUser: AppUser) {
  return (
    appUser.fullName?.trim() ||
    appUser.email.split("@")[0].replace(/[._-]+/g, " ")
  );
}

function buildDraftFromRows(input: {
  appUser: AppUser;
  profileRow?: typeof onboardingProfiles.$inferSelect | null;
  healthRow?: typeof healthFlags.$inferSelect | null;
  goalRow?: typeof userGoals.$inferSelect | null;
  reminderRow?: typeof reminderSettings.$inferSelect | null;
  fastingRow?: typeof fastingSettings.$inferSelect | null;
}): OnboardingDraft {
  const base = createBlankOnboardingDraft(deriveName(input.appUser));

  return mergeDraft(base, {
    name: deriveName(input.appUser),
    age: input.profileRow?.age ?? base.age,
    sex: (input.profileRow?.sex as OnboardingDraft["sex"]) ?? base.sex,
    heightCm: input.profileRow?.heightCm ?? base.heightCm,
    weightKg: toNumber(input.profileRow?.weightKg, base.weightKg) ?? base.weightKg,
    waistCm: toNumber(input.profileRow?.waistCm, base.waistCm),
    goal: (input.goalRow?.goalType as OnboardingDraft["goal"]) ?? base.goal,
    sittingHours: input.profileRow?.sittingHours ?? base.sittingHours,
    workType: (input.profileRow?.workType as OnboardingDraft["workType"]) ?? base.workType,
    wakeTime: input.profileRow?.wakeTime?.slice(0, 5) ?? base.wakeTime,
    sleepTime: input.profileRow?.sleepTime?.slice(0, 5) ?? base.sleepTime,
    stressLevel: input.profileRow?.stressLevel ?? base.stressLevel,
    stepsAverage: input.profileRow?.averageSteps ?? base.stepsAverage,
    healthFlags: {
      kneePain: input.healthRow?.kneePain ?? base.healthFlags.kneePain,
      backPain: input.healthRow?.backPain ?? base.healthFlags.backPain,
      hypertension: input.healthRow?.hypertension ?? base.healthFlags.hypertension,
      diabetes: input.healthRow?.diabetes ?? base.healthFlags.diabetes,
      heartHistory: input.healthRow?.heartHistory ?? base.healthFlags.heartHistory,
      shortnessOfBreath:
        input.healthRow?.shortnessOfBreath ?? base.healthFlags.shortnessOfBreath,
      chestPain: input.healthRow?.chestPain ?? base.healthFlags.chestPain,
      dizzinessOrFainting:
        input.healthRow?.dizzinessOrFainting ?? base.healthFlags.dizzinessOrFainting,
      doctorRestriction:
        input.healthRow?.doctorRestriction ?? base.healthFlags.doctorRestriction,
      pregnancy: input.healthRow?.pregnancy ?? base.healthFlags.pregnancy,
    },
    readiness: {
      walkMinutes:
        ((input.profileRow?.walkMinutes as OnboardingDraft["readiness"]["walkMinutes"]) ??
          base.readiness.walkMinutes),
      chairStandWithoutHands:
        input.profileRow?.chairStandWithoutHands ?? base.readiness.chairStandWithoutHands,
      wallPushUp: input.profileRow?.wallPushUp ?? base.readiness.wallPushUp,
      exerciseExperience:
        (input.profileRow?.exerciseExperience as OnboardingDraft["readiness"]["exerciseExperience"]) ??
        base.readiness.exerciseExperience,
      mobilityDifficulty:
        input.profileRow?.mobilityDifficulty ?? base.readiness.mobilityDifficulty,
    },
    equipment:
      (input.profileRow?.equipmentAccess as OnboardingDraft["equipment"]) ?? base.equipment,
    eatingPattern: {
      mealsPerDay: input.profileRow?.mealsPerDay ?? base.eatingPattern.mealsPerDay,
      contexts: input.profileRow?.eatingContexts ?? base.eatingPattern.contexts,
      challenges: input.profileRow?.eatingChallenges ?? base.eatingPattern.challenges,
      dietaryStyle:
        (input.profileRow?.dietaryStyle as OnboardingDraft["eatingPattern"]["dietaryStyle"]) ??
        base.eatingPattern.dietaryStyle,
      waterIntakeLiters:
        toNumber(input.profileRow?.waterIntakeLiters, base.eatingPattern.waterIntakeLiters) ??
        base.eatingPattern.waterIntakeLiters,
    },
    fastingPreference:
      (input.fastingRow?.protocol as OnboardingDraft["fastingPreference"]) ??
      base.fastingPreference,
    reminders: {
      standUpReminder:
        input.reminderRow?.standUpReminder ?? base.reminders.standUpReminder,
      drinkWaterReminder:
        input.reminderRow?.drinkWaterReminder ?? base.reminders.drinkWaterReminder,
      mealReminder: input.reminderRow?.mealReminder ?? base.reminders.mealReminder,
      workoutReminder:
        input.reminderRow?.workoutReminder ?? base.reminders.workoutReminder,
      sleepReminder: input.reminderRow?.sleepReminder ?? base.reminders.sleepReminder,
      weeklyCheckInReminder:
        input.reminderRow?.weeklyCheckInReminder ??
        base.reminders.weeklyCheckInReminder,
      preferredBlocks:
        (input.reminderRow?.preferredBlocks as OnboardingDraft["reminders"]["preferredBlocks"]) ??
        (input.profileRow?.preferredReminderBlocks as OnboardingDraft["reminders"]["preferredBlocks"]) ??
        base.reminders.preferredBlocks,
    },
    disclaimerAccepted:
      input.profileRow?.disclaimerAccepted ?? base.disclaimerAccepted,
  });
}

function buildProfileFromRows(input: {
  appUser: AppUser;
  profileRow?: typeof onboardingProfiles.$inferSelect | null;
  healthRow?: typeof healthFlags.$inferSelect | null;
  goalRow?: typeof userGoals.$inferSelect | null;
  reminderRow?: typeof reminderSettings.$inferSelect | null;
  fastingRow?: typeof fastingSettings.$inferSelect | null;
}): Profile {
  const draft = buildDraftFromRows(input);

  return {
    ...draft,
    id: input.appUser.id,
    email: input.appUser.email,
    onboardingCompleted: input.appUser.onboardingCompleted,
    createdAt: input.appUser.createdAt,
    updatedAt: input.appUser.updatedAt,
    generatedPlan: generatePlan(draft),
  };
}

function mapMealLog(row: typeof mealLogs.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    date: row.mealDate,
    mealType: row.mealType as AppState["mealLogs"][number]["mealType"],
    foodIds: row.foodItemIds,
    mealPhotoAssetId: row.mealPhotoAssetId ?? null,
    note: row.note ?? undefined,
    totalKcal: row.totalKcal,
    totalProtein: toNumber(row.totalProtein, 0) ?? 0,
    totalFiber: toNumber(row.totalFiber, 0) ?? 0,
    metadata: (row.metadata as Record<string, unknown> | null) ?? null,
  };
}

function mapHydrationLog(row: typeof hydrationLogs.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    date: row.logDate,
    amountMl: row.amountMl,
  };
}

function mapWorkoutSession(row: typeof workoutSessions.$inferSelect): WorkoutSession {
  return {
    id: row.id,
    userId: row.userId,
    date: row.sessionDate,
    workoutTrack: row.workoutTrack as WorkoutSession["workoutTrack"],
    workoutTitle: row.workoutTitle,
    exerciseIds: row.exerciseIds,
    durationMin: row.durationMin,
    completed: row.status === "completed",
    effort: row.effort,
    painAfter: row.painAfter as WorkoutSession["painAfter"],
  };
}

function mapProgressEntry(row: typeof progressEntries.$inferSelect): ProgressEntry {
  return {
    id: row.id,
    userId: row.userId,
    date: row.entryDate,
    weightKg: toNumber(row.weightKg),
    waistCm: toNumber(row.waistCm),
    steps: row.steps,
    energy: row.energy,
    sleepQuality: row.sleepQuality,
    painLevel: row.painLevel,
    sedentaryBreaksCompleted: row.sedentaryBreaksCompleted,
    waterMl: row.waterMl,
    workoutsCompleted: row.workoutsCompleted,
    motivation: row.motivation,
    nonScaleWin: row.nonScaleWin ?? undefined,
    note: row.note ?? undefined,
    mood: row.mood ?? undefined,
  };
}

function mapReviewRow(row: typeof weeklyReviews.$inferSelect): WeeklyReview {
  return {
    id: row.id,
    userId: row.userId,
    startDate: row.periodStart,
    endDate: row.periodEnd,
    adherenceScore: row.adherenceScore,
    progressScore: row.progressScore,
    recoveryScore: row.recoveryScore,
    weightChange: toNumber(row.weightChange, 0) ?? 0,
    waistChange: toNumber(row.waistChange, 0) ?? 0,
    recommendations: row.recommendationList as WeeklyReview["recommendations"],
    coachMessage: row.explanation,
    changeReasons: row.changeReasons,
    signalSummary: row.signalSummary,
    nextWeekStatus: row.nextWeekStatus as WeeklyReview["nextWeekStatus"],
    nextWeekFocus: row.nextWeekFocus,
  };
}

function buildCoachRecommendationRows(profile: OnboardingDraft) {
  const plan = generatePlan(profile);

  return [
    {
      category: "safety",
      status: plan.saferTrack ? "caution" : "active",
      summary: plan.saferTrack
        ? "Mulai dari jalur aman dan low-impact."
        : "Tubuh Anda siap untuk progres bertahap yang tetap konservatif.",
      explanation:
        plan.warningMessage ??
        "DeskFit menurunkan atau menjaga intensitas supaya progres terasa lebih aman dijalani.",
      effectiveWeek: 1,
      payload: {
        workoutTrack: plan.workoutTrack,
        saferTrack: plan.saferTrack,
      },
    },
    {
      category: "nutrition",
      status: "active",
      summary: `Target protein ${plan.proteinTargetRange[0]}-${plan.proteinTargetRange[1]} g per hari.`,
      explanation:
        "Fokus awal ada pada makan yang lebih stabil, bukan diet ekstrem atau pembatasan agresif.",
      effectiveWeek: 1,
      payload: {
        calorieTargetRange: plan.calorieTargetRange,
        hydrationTargetMl: plan.hydrationTargetMl,
      },
    },
    {
      category: "movement",
      status: "active",
      summary: `Break duduk tiap ${plan.sedentaryBreakEveryMinutes} menit dan target gerak harian yang naik pelan.`,
      explanation:
        "DeskFit memecah target menjadi snack gerak singkat supaya pengguna desk-worker lebih realistis menjalaninya.",
      effectiveWeek: 1,
      payload: {
        dailyMovementTarget: plan.dailyMovementTarget,
        dailyStepTarget: plan.dailyStepTarget,
      },
    },
  ];
}

async function fetchProfileRows(userId: string) {
  const db = ensureDb();

  const [
    appUserRow,
    profileRow,
    healthRow,
    goalRow,
    reminderRow,
    fastingRow,
  ] = await Promise.all([
    db.query.appUsers.findFirst({
      where: eq(appUsers.id, userId),
    }),
    db.query.onboardingProfiles.findFirst({
      where: eq(onboardingProfiles.userId, userId),
    }),
    db.query.healthFlags.findFirst({
      where: eq(healthFlags.userId, userId),
    }),
    db.query.userGoals.findFirst({
      where: eq(userGoals.userId, userId),
    }),
    db.query.reminderSettings.findFirst({
      where: eq(reminderSettings.userId, userId),
    }),
    db.query.fastingSettings.findFirst({
      where: eq(fastingSettings.userId, userId),
    }),
  ]);

  return { appUserRow, profileRow, healthRow, goalRow, reminderRow, fastingRow };
}

async function upsertProfilePayload(
  userId: string,
  draft: OnboardingDraft,
  options: { completed: boolean; regenerateDerived: boolean },
) {
  const db = ensureDb();
  const plan = generatePlan(draft);

  await db
    .insert(appUsers)
    .values({
      id: userId,
      email: `${userId}@deskfit.local`,
      fullName: draft.name,
      onboardingCompleted: options.completed,
    })
    .onConflictDoUpdate({
      target: appUsers.id,
      set: {
        fullName: draft.name,
        onboardingCompleted: options.completed,
        updatedAt: new Date(),
      },
    });

  await db
    .insert(onboardingProfiles)
    .values({
      userId,
      age: draft.age,
      sex: draft.sex,
      heightCm: draft.heightCm,
      weightKg: String(draft.weightKg),
      waistCm: draft.waistCm ? String(draft.waistCm) : null,
      sittingHours: draft.sittingHours,
      workType: draft.workType,
      wakeTime: draft.wakeTime,
      sleepTime: draft.sleepTime,
      preferredReminderBlocks: draft.reminders.preferredBlocks,
      stressLevel: draft.stressLevel,
      averageSteps: draft.stepsAverage ?? null,
      equipmentAccess: draft.equipment,
      eatingContexts: draft.eatingPattern.contexts,
      eatingChallenges: draft.eatingPattern.challenges,
      dietaryStyle: draft.eatingPattern.dietaryStyle,
      mealsPerDay: draft.eatingPattern.mealsPerDay,
      waterIntakeLiters: String(draft.eatingPattern.waterIntakeLiters),
      exerciseExperience: draft.readiness.exerciseExperience,
      walkMinutes: draft.readiness.walkMinutes,
      chairStandWithoutHands: draft.readiness.chairStandWithoutHands,
      wallPushUp: draft.readiness.wallPushUp,
      mobilityDifficulty: draft.readiness.mobilityDifficulty,
      disclaimerAccepted: draft.disclaimerAccepted,
    })
    .onConflictDoUpdate({
      target: onboardingProfiles.userId,
      set: {
        age: draft.age,
        sex: draft.sex,
        heightCm: draft.heightCm,
        weightKg: String(draft.weightKg),
        waistCm: draft.waistCm ? String(draft.waistCm) : null,
        sittingHours: draft.sittingHours,
        workType: draft.workType,
        wakeTime: draft.wakeTime,
        sleepTime: draft.sleepTime,
        preferredReminderBlocks: draft.reminders.preferredBlocks,
        stressLevel: draft.stressLevel,
        averageSteps: draft.stepsAverage ?? null,
        equipmentAccess: draft.equipment,
        eatingContexts: draft.eatingPattern.contexts,
        eatingChallenges: draft.eatingPattern.challenges,
        dietaryStyle: draft.eatingPattern.dietaryStyle,
        mealsPerDay: draft.eatingPattern.mealsPerDay,
        waterIntakeLiters: String(draft.eatingPattern.waterIntakeLiters),
        exerciseExperience: draft.readiness.exerciseExperience,
        walkMinutes: draft.readiness.walkMinutes,
        chairStandWithoutHands: draft.readiness.chairStandWithoutHands,
        wallPushUp: draft.readiness.wallPushUp,
        mobilityDifficulty: draft.readiness.mobilityDifficulty,
        disclaimerAccepted: draft.disclaimerAccepted,
        updatedAt: new Date(),
      },
    });

  await db
    .insert(healthFlags)
    .values({
      userId,
      kneePain: draft.healthFlags.kneePain,
      backPain: draft.healthFlags.backPain,
      hypertension: draft.healthFlags.hypertension,
      diabetes: draft.healthFlags.diabetes,
      heartHistory: draft.healthFlags.heartHistory,
      shortnessOfBreath: draft.healthFlags.shortnessOfBreath,
      chestPain: draft.healthFlags.chestPain,
      dizzinessOrFainting: draft.healthFlags.dizzinessOrFainting,
      doctorRestriction: draft.healthFlags.doctorRestriction,
      pregnancy: draft.healthFlags.pregnancy,
    })
    .onConflictDoUpdate({
      target: healthFlags.userId,
      set: {
        kneePain: draft.healthFlags.kneePain,
        backPain: draft.healthFlags.backPain,
        hypertension: draft.healthFlags.hypertension,
        diabetes: draft.healthFlags.diabetes,
        heartHistory: draft.healthFlags.heartHistory,
        shortnessOfBreath: draft.healthFlags.shortnessOfBreath,
        chestPain: draft.healthFlags.chestPain,
        dizzinessOrFainting: draft.healthFlags.dizzinessOrFainting,
        doctorRestriction: draft.healthFlags.doctorRestriction,
        pregnancy: draft.healthFlags.pregnancy,
        updatedAt: new Date(),
      },
    });

  await db
    .insert(reminderSettings)
    .values({
      userId,
      standUpReminder: draft.reminders.standUpReminder,
      drinkWaterReminder: draft.reminders.drinkWaterReminder,
      mealReminder: draft.reminders.mealReminder,
      workoutReminder: draft.reminders.workoutReminder,
      sleepReminder: draft.reminders.sleepReminder,
      weeklyCheckInReminder: draft.reminders.weeklyCheckInReminder,
      preferredBlocks: draft.reminders.preferredBlocks,
    })
    .onConflictDoUpdate({
      target: reminderSettings.userId,
      set: {
        standUpReminder: draft.reminders.standUpReminder,
        drinkWaterReminder: draft.reminders.drinkWaterReminder,
        mealReminder: draft.reminders.mealReminder,
        workoutReminder: draft.reminders.workoutReminder,
        sleepReminder: draft.reminders.sleepReminder,
        weeklyCheckInReminder: draft.reminders.weeklyCheckInReminder,
        preferredBlocks: draft.reminders.preferredBlocks,
        updatedAt: new Date(),
      },
    });

  await db
    .insert(fastingSettings)
    .values({
      userId,
      protocol: draft.fastingPreference,
      status: plan.fastingStatus,
      cautionText: plan.warningMessage ?? null,
      windowStart:
        draft.fastingPreference === "12:12"
          ? "08:00"
          : draft.fastingPreference === "14:10"
            ? "09:00"
            : draft.fastingPreference === "16:8"
              ? "10:00"
              : null,
      windowEnd:
        draft.fastingPreference === "12:12"
          ? "20:00"
          : draft.fastingPreference === "14:10"
            ? "19:00"
            : draft.fastingPreference === "16:8"
              ? "18:00"
              : null,
    })
    .onConflictDoUpdate({
      target: fastingSettings.userId,
      set: {
        protocol: draft.fastingPreference,
        status: plan.fastingStatus,
        cautionText: plan.warningMessage ?? null,
        windowStart:
          draft.fastingPreference === "12:12"
            ? "08:00"
            : draft.fastingPreference === "14:10"
              ? "09:00"
              : draft.fastingPreference === "16:8"
                ? "10:00"
                : null,
        windowEnd:
          draft.fastingPreference === "12:12"
            ? "20:00"
            : draft.fastingPreference === "14:10"
              ? "19:00"
              : draft.fastingPreference === "16:8"
                ? "18:00"
                : null,
        updatedAt: new Date(),
      },
    });

  if (!options.regenerateDerived) {
    return;
  }

  const materialized = materializeWorkoutProgram(draft);

  await db
    .insert(userGoals)
    .values({
      userId,
      goalType: draft.goal,
      trackName: materialized.trackName,
      readinessScore: materialized.readinessScore,
      riskScore: materialized.riskScore,
      startingWeek: 1,
      workoutPath: materialized.workoutPath,
      fastingStatus: plan.fastingStatus,
      safetyNotes: materialized.safetyNotes,
      nextActions: materialized.nextActions,
      calorieTargetMin: plan.calorieTargetRange[0],
      calorieTargetMax: plan.calorieTargetRange[1],
      proteinTargetMin: plan.proteinTargetRange[0],
      proteinTargetMax: plan.proteinTargetRange[1],
      waterTargetMl: plan.hydrationTargetMl,
      breakCadenceMinutes: plan.sedentaryBreakEveryMinutes,
      mealFocus: [
        "Protein dulu di tiap makan utama.",
        "Rapikan minuman manis dan camilan kantor secara bertahap.",
        "Jaga ritme makan agar energi kerja tetap stabil.",
      ],
    })
    .onConflictDoUpdate({
      target: userGoals.userId,
      set: {
        goalType: draft.goal,
        trackName: materialized.trackName,
        readinessScore: materialized.readinessScore,
        riskScore: materialized.riskScore,
        startingWeek: 1,
        workoutPath: materialized.workoutPath,
        fastingStatus: plan.fastingStatus,
        safetyNotes: materialized.safetyNotes,
        nextActions: materialized.nextActions,
        calorieTargetMin: plan.calorieTargetRange[0],
        calorieTargetMax: plan.calorieTargetRange[1],
        proteinTargetMin: plan.proteinTargetRange[0],
        proteinTargetMax: plan.proteinTargetRange[1],
        waterTargetMl: plan.hydrationTargetMl,
        breakCadenceMinutes: plan.sedentaryBreakEveryMinutes,
        mealFocus: [
          "Protein dulu di tiap makan utama.",
          "Rapikan minuman manis dan camilan kantor secara bertahap.",
          "Jaga ritme makan agar energi kerja tetap stabil.",
        ],
        updatedAt: new Date(),
      },
    });

  await db
    .insert(notificationPreferences)
    .values({
      userId,
      pushEnabled: true,
      emailEnabled: true,
      quietHoursStart: "22:00",
      quietHoursEnd: "06:00",
    })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: {
        updatedAt: new Date(),
      },
    });

  await db.delete(coachRecommendations).where(eq(coachRecommendations.userId, userId));
  const recommendationRows = buildCoachRecommendationRows(draft);
  if (recommendationRows.length) {
    await db.insert(coachRecommendations).values(
      recommendationRows.map((row) => ({
        userId,
        ...row,
      })),
    );
  }

  await db.delete(workoutPrograms).where(eq(workoutPrograms.userId, userId));

  const [programRow] = await db
    .insert(workoutPrograms)
    .values({
      userId,
      trackName: materialized.trackName,
      workoutPath: materialized.workoutPath,
      currentWeek: materialized.currentWeek,
      currentPhase: materialized.currentPhase,
      readinessScore: materialized.readinessScore,
      riskScore: materialized.riskScore,
      programStatus: "active",
      safetyNotes: materialized.safetyNotes,
      nextActions: materialized.nextActions,
      latestAdjustment: materialized.latestAdjustment,
    })
    .returning();

  const insertedDays = await db
    .insert(workoutDays)
    .values(
      materialized.days.map((day) => ({
        programId: programRow.id,
        weekNumber: day.weekNumber,
        dayNumber: day.dayNumber,
        title: day.title,
        phase: day.phase,
        focus: day.focus,
        targetDurationMin: day.targetDurationMin,
        status: day.status,
        caution: day.caution ?? null,
        isRecommendedToday: day.isRecommendedToday,
      })),
    )
    .returning();

  const insertedDayMap = new Map(
    insertedDays.map((day) => [`${day.weekNumber}-${day.dayNumber}`, day.id]),
  );

  const dayExerciseRows = materialized.days.flatMap((day) =>
    day.exercises.map((exercise) => ({
      workoutDayId: insertedDayMap.get(`${day.weekNumber}-${day.dayNumber}`)!,
      exerciseId: exercise.exerciseId,
      sortOrder: exercise.sortOrder,
      sets: exercise.sets,
      reps: exercise.reps,
      duration: exercise.duration,
      instructions: exercise.instructions,
      regressionOption: exercise.regressionOption,
      progressionOption: exercise.progressionOption,
    })),
  );

  if (dayExerciseRows.length) {
    await db.insert(workoutExercises).values(dayExerciseRows);
  }
}

async function upsertLatestWeeklyReview(userId: string) {
  const db = ensureDb();
  const snapshot = await fetchProfileRows(userId);
  if (!snapshot.appUserRow) return;

  const appUser = toAppUser(snapshot.appUserRow);
  const profile = buildProfileFromRows({
    appUser,
    profileRow: snapshot.profileRow,
    healthRow: snapshot.healthRow,
    goalRow: snapshot.goalRow,
    reminderRow: snapshot.reminderRow,
    fastingRow: snapshot.fastingRow,
  });

  const [mealRows, workoutRows, progressRows] = await Promise.all([
    db.query.mealLogs.findMany({
      where: eq(mealLogs.userId, userId),
      orderBy: [asc(mealLogs.mealDate)],
    }),
    db.query.workoutSessions.findMany({
      where: eq(workoutSessions.userId, userId),
      orderBy: [asc(workoutSessions.sessionDate)],
    }),
    db.query.progressEntries.findMany({
      where: eq(progressEntries.userId, userId),
      orderBy: [asc(progressEntries.entryDate)],
    }),
  ]);

  const review = buildWeeklyReview(profile, {
    mealLogs: mealRows.map(mapMealLog),
    workoutSessions: workoutRows.map(mapWorkoutSession),
    progressEntries: progressRows.map(mapProgressEntry),
  });

  const existing = await db.query.weeklyReviews.findFirst({
    where: and(
      eq(weeklyReviews.userId, userId),
      eq(weeklyReviews.periodStart, review.startDate),
      eq(weeklyReviews.periodEnd, review.endDate),
    ),
  });

  const reviewValues = {
    userId,
    periodStart: review.startDate,
    periodEnd: review.endDate,
    adherenceScore: review.adherenceScore,
    progressScore: review.progressScore,
    recoveryScore: review.recoveryScore,
    weightChange: String(review.weightChange),
    waistChange: String(review.waistChange),
    recommendationType: review.recommendations[0] ?? "stay-the-course",
    explanation: review.coachMessage,
    nextWeekAdjustment: review.nextWeekStatus,
    recommendationList: review.recommendations,
    changeReasons: review.changeReasons,
    signalSummary: review.signalSummary,
    nextWeekStatus: review.nextWeekStatus,
    nextWeekFocus: review.nextWeekFocus,
  };

  if (existing) {
    await db
      .update(weeklyReviews)
      .set({
        ...reviewValues,
        updatedAt: new Date(),
      })
      .where(eq(weeklyReviews.id, existing.id));
    return;
  }

  await db.insert(weeklyReviews).values(reviewValues);
}

async function upsertProgressRow(
  userId: string,
  date: string,
  patch: Partial<ProgressEntry>,
) {
  const db = ensureDb();
  const existing = await db.query.progressEntries.findFirst({
    where: and(eq(progressEntries.userId, userId), eq(progressEntries.entryDate, date)),
  });

  const values = {
    weightKg:
      patch.weightKg !== undefined ? String(patch.weightKg) : existing?.weightKg ?? null,
    waistCm:
      patch.waistCm !== undefined ? String(patch.waistCm) : existing?.waistCm ?? null,
    steps: patch.steps ?? existing?.steps ?? 0,
    energy: patch.energy ?? existing?.energy ?? 3,
    sleepQuality: patch.sleepQuality ?? existing?.sleepQuality ?? 3,
    painLevel: patch.painLevel ?? existing?.painLevel ?? 2,
    sedentaryBreaksCompleted:
      patch.sedentaryBreaksCompleted ?? existing?.sedentaryBreaksCompleted ?? 0,
    waterMl: patch.waterMl ?? existing?.waterMl ?? 0,
    workoutsCompleted: patch.workoutsCompleted ?? existing?.workoutsCompleted ?? 0,
    motivation: patch.motivation ?? existing?.motivation ?? 3,
    nonScaleWin:
      patch.nonScaleWin !== undefined ? patch.nonScaleWin : existing?.nonScaleWin ?? null,
    mood: patch.mood !== undefined ? patch.mood : existing?.mood ?? null,
    note: patch.note !== undefined ? patch.note : existing?.note ?? null,
  };

  if (existing) {
    await db
      .update(progressEntries)
      .set({
        ...values,
        updatedAt: new Date(),
      })
      .where(eq(progressEntries.id, existing.id));
    return;
  }

  await db.insert(progressEntries).values({
    userId,
    entryDate: date,
    ...values,
  });
}

export const liveRepository: AppRepository = {
  async getAppUser(userId) {
    const db = ensureDb();
    const row = await db.query.appUsers.findFirst({
      where: eq(appUsers.id, userId),
    });
    return row ? toAppUser(row) : null;
  },

  async syncUser(payload: AuthSyncPayload) {
    const db = ensureDb();
    const [row] = await db
      .insert(appUsers)
      .values({
        id: payload.id,
        email: payload.email,
        fullName: payload.fullName ?? null,
        avatarUrl: payload.avatarUrl ?? null,
        onboardingCompleted: false,
      })
      .onConflictDoUpdate({
        target: appUsers.id,
        set: {
          email: payload.email,
          fullName: payload.fullName ?? null,
          avatarUrl: payload.avatarUrl ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();

    return toAppUser(row);
  },

  async getAppState(userId) {
    const db = ensureDb();
    const snapshot = await fetchProfileRows(userId);

    if (!snapshot.appUserRow) {
      throw new Error("App user not found in Neon.");
    }

    const appUser = toAppUser(snapshot.appUserRow);
    const profile = buildProfileFromRows({
      appUser,
      profileRow: snapshot.profileRow,
      healthRow: snapshot.healthRow,
      goalRow: snapshot.goalRow,
      reminderRow: snapshot.reminderRow,
      fastingRow: snapshot.fastingRow,
    });

    const [
      mealRows,
      hydrationRows,
      workoutRows,
      progressRows,
      reviewRows,
      breakRows,
      checkinRows,
      recommendationRows,
    ] = await Promise.all([
      db.query.mealLogs.findMany({
        where: eq(mealLogs.userId, userId),
        orderBy: [asc(mealLogs.mealDate)],
      }),
      db.query.hydrationLogs.findMany({
        where: eq(hydrationLogs.userId, userId),
        orderBy: [asc(hydrationLogs.logDate)],
      }),
      db.query.workoutSessions.findMany({
        where: eq(workoutSessions.userId, userId),
        orderBy: [asc(workoutSessions.sessionDate)],
      }),
      db.query.progressEntries.findMany({
        where: eq(progressEntries.userId, userId),
        orderBy: [asc(progressEntries.entryDate)],
      }),
      db.query.weeklyReviews.findMany({
        where: eq(weeklyReviews.userId, userId),
        orderBy: [desc(weeklyReviews.periodEnd)],
      }),
      db.query.sedentaryBreakLogs.findMany({
        where: eq(sedentaryBreakLogs.userId, userId),
        orderBy: [asc(sedentaryBreakLogs.logDate)],
      }),
      db.query.dailyCheckins.findMany({
        where: eq(dailyCheckins.userId, userId),
        orderBy: [asc(dailyCheckins.checkinDate)],
      }),
      db.query.coachRecommendations.findMany({
        where: eq(coachRecommendations.userId, userId),
        orderBy: [asc(coachRecommendations.effectiveWeek)],
      }),
    ]);

    const mappedMeals = mealRows.map(mapMealLog);
    const mappedWorkouts = workoutRows.map(mapWorkoutSession);
    const mappedProgress = progressRows.map(mapProgressEntry);
    const generatedReview = buildWeeklyReview(profile, {
      mealLogs: mappedMeals,
      workoutSessions: mappedWorkouts,
      progressEntries: mappedProgress,
    });

    const mappedReviews =
      reviewRows.length > 0 ? reviewRows.map(mapReviewRow) : [generatedReview];

    return {
      mode: "live",
      activeUserId: userId,
      profiles: [profile],
      onboardingDraft: buildDraftFromRows({
        appUser,
        profileRow: snapshot.profileRow,
        healthRow: snapshot.healthRow,
        goalRow: snapshot.goalRow,
        reminderRow: snapshot.reminderRow,
        fastingRow: snapshot.fastingRow,
      }),
      mealLogs: mappedMeals,
      hydrationLogs: hydrationRows.map(mapHydrationLog),
      workoutSessions: mappedWorkouts,
      progressEntries: mappedProgress,
      weeklyReviews: mappedReviews,
      reminders: buildReminderPreview(profile.reminders),
      sedentaryBreakLogs: breakRows.map<SedentaryBreakLog>((row) => ({
        id: row.id,
        userId: row.userId,
        date: row.logDate,
        durationMin: row.durationMin,
        source: row.source,
      })),
      dailyCheckins: checkinRows.map<DailyCheckin>((row) => ({
        id: row.id,
        userId: row.userId,
        date: row.checkinDate,
        energy: row.energy,
        pain: row.pain,
        sleepQuality: row.sleepQuality,
        motivation: row.motivation,
        notes: row.notes ?? undefined,
      })),
      coachRecommendations: recommendationRows.map((row) => ({
        id: row.id,
        userId: row.userId,
        category: row.category,
        status: row.status,
        summary: row.summary,
        explanation: row.explanation,
        effectiveWeek: row.effectiveWeek,
      })),
    };
  },

  async saveOnboardingDraft(userId, draft) {
    const currentState = await this.getAppState(userId);
    const baseDraft = currentState.onboardingDraft ?? createBlankOnboardingDraft();
    const mergedDraft = mergeDraft(baseDraft, draft);
    await upsertProfilePayload(userId, mergedDraft, {
      completed: false,
      regenerateDerived: false,
    });
    return this.getAppState(userId);
  },

  async completeOnboarding(userId, draft) {
    await upsertProfilePayload(userId, draft, {
      completed: true,
      regenerateDerived: true,
    });
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async updateProfile(userId, draft) {
    const currentState = await this.getAppState(userId);
    const currentProfile = currentState.profiles[0] ?? createBlankOnboardingDraft();
    const mergedDraft = mergeDraft(currentProfile, draft);
    await upsertProfilePayload(userId, mergedDraft, {
      completed: true,
      regenerateDerived: true,
    });
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async addMealLog(userId, payload: MealLogInput) {
    const db = ensureDb();
    const totals = getMealTotals(payload.foodIds);
    const [inserted] = await db.insert(mealLogs).values({
      userId,
      mealDate: payload.date ?? getTodayKey(),
      mealType: payload.mealType,
      foodItemIds: payload.foodIds,
      mealPhotoAssetId: payload.mealPhotoAssetId ?? null,
      note: payload.note ?? null,
      totalKcal: totals.totalKcal,
      totalProtein: String(totals.totalProtein),
      totalFiber: String(totals.totalFiber),
      metadata: payload.metadata ?? null,
    }).returning({
      id: mealLogs.id,
    });
    await upsertLatestWeeklyReview(userId);
    return {
      state: await this.getAppState(userId),
      mealLogId: inserted.id,
    };
  },

  async updateMealLog(userId, mealLogId, payload) {
    const db = ensureDb();
    const current = await db.query.mealLogs.findFirst({
      where: and(eq(mealLogs.id, mealLogId), eq(mealLogs.userId, userId)),
    });
    if (!current) return this.getAppState(userId);

    const foodIds = payload.foodIds ?? current.foodItemIds;
    const totals = getMealTotals(foodIds);

    await db
      .update(mealLogs)
      .set({
        mealType: payload.mealType ?? current.mealType,
        foodItemIds: foodIds,
        mealPhotoAssetId:
          payload.mealPhotoAssetId !== undefined
            ? payload.mealPhotoAssetId
            : current.mealPhotoAssetId,
        note: payload.note ?? current.note,
        totalKcal: totals.totalKcal,
        totalProtein: String(totals.totalProtein),
        totalFiber: String(totals.totalFiber),
        metadata:
          payload.metadata !== undefined
            ? payload.metadata
            : (current.metadata as Record<string, unknown> | null) ?? null,
        updatedAt: new Date(),
      })
      .where(eq(mealLogs.id, current.id));

    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async deleteMealLog(userId, mealLogId) {
    const db = ensureDb();
    await db
      .delete(mealLogs)
      .where(and(eq(mealLogs.id, mealLogId), eq(mealLogs.userId, userId)));
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async addHydrationLog(userId, amountMl, date) {
    const db = ensureDb();
    const effectiveDate = date ?? getTodayKey();
    await db.insert(hydrationLogs).values({
      userId,
      logDate: effectiveDate,
      amountMl,
    });

    const current = await db.query.progressEntries.findFirst({
      where: and(eq(progressEntries.userId, userId), eq(progressEntries.entryDate, effectiveDate)),
    });

    await upsertProgressRow(userId, effectiveDate, {
      waterMl: (current?.waterMl ?? 0) + amountMl,
    });
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async markWorkoutStarted(userId, payload) {
    const db = ensureDb();
    const state = await this.getAppState(userId);
    const profile = state.profiles[0];
    await db.insert(workoutSessions).values({
      userId,
      sessionDate: payload.date ?? getTodayKey(),
      workoutTrack: profile.generatedPlan.workoutTrack,
      workoutTitle: payload.title,
      durationMin: 0,
      status: "started",
      effort: 0,
      painAfter: "same",
      startedAt: new Date(),
      exerciseIds: [],
    });
    return this.getAppState(userId);
  },

  async markWorkoutCompleted(userId, payload: WorkoutCompletionInput) {
    const db = ensureDb();
    const effectiveDate = payload.date ?? getTodayKey();
    const state = await this.getAppState(userId);
    const profile = state.profiles[0];

    await db.insert(workoutSessions).values({
      userId,
      sessionDate: effectiveDate,
      workoutTrack: profile.generatedPlan.workoutTrack,
      workoutTitle: payload.title,
      durationMin: payload.durationMin,
      status: "completed",
      effort: payload.effort,
      painAfter: payload.painAfter,
      startedAt: new Date(),
      completedAt: new Date(),
      exerciseIds: payload.exerciseIds,
    });

    const current = await db.query.progressEntries.findFirst({
      where: and(eq(progressEntries.userId, userId), eq(progressEntries.entryDate, effectiveDate)),
    });
    await upsertProgressRow(userId, effectiveDate, {
      workoutsCompleted: (current?.workoutsCompleted ?? 0) + 1,
    });
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async rateWorkoutEffort(userId, sessionId, effort) {
    const db = ensureDb();
    await db
      .update(workoutSessions)
      .set({
        effort,
        updatedAt: new Date(),
      })
      .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, userId)));
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async logSedentaryBreak(userId, count = 1, date) {
    const db = ensureDb();
    const effectiveDate = date ?? getTodayKey();
    await db.insert(sedentaryBreakLogs).values(
      Array.from({ length: count }, () => ({
        userId,
        logDate: effectiveDate,
        durationMin: 3,
        source: "manual",
      })),
    );

    const current = await db.query.progressEntries.findFirst({
      where: and(eq(progressEntries.userId, userId), eq(progressEntries.entryDate, effectiveDate)),
    });
    await upsertProgressRow(userId, effectiveDate, {
      sedentaryBreaksCompleted: (current?.sedentaryBreaksCompleted ?? 0) + count,
    });
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async submitDailyCheckin(userId, payload: DailyCheckinInput) {
    const db = ensureDb();
    const effectiveDate = payload.date ?? getTodayKey();

    await db.insert(dailyCheckins).values({
      userId,
      checkinDate: effectiveDate,
      energy: payload.energy ?? 3,
      pain: payload.painLevel ?? 2,
      sleepQuality: payload.sleepQuality ?? 3,
      motivation: payload.motivation ?? 3,
      notes: payload.note ?? null,
    });

    await upsertProgressRow(userId, effectiveDate, {
      energy: payload.energy,
      painLevel: payload.painLevel,
      sleepQuality: payload.sleepQuality,
      motivation: payload.motivation,
      mood: payload.mood,
      note: payload.note,
      weightKg: payload.weightKg,
      waistCm: payload.waistCm,
      steps: payload.steps,
      nonScaleWin: payload.nonScaleWin,
    });
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async upsertProgressEntry(userId, payload) {
    await upsertProgressRow(userId, payload.date ?? getTodayKey(), payload);
    await upsertLatestWeeklyReview(userId);
    return this.getAppState(userId);
  },

  async getDailyNutritionSummary(userId, date) {
    const db = ensureDb();
    const [dailyMeals, dailyHydration] = await Promise.all([
      db.query.mealLogs.findMany({
        where: and(eq(mealLogs.userId, userId), eq(mealLogs.mealDate, date)),
      }),
      db.query.hydrationLogs.findMany({
        where: and(eq(hydrationLogs.userId, userId), eq(hydrationLogs.logDate, date)),
      }),
    ]);

    const waterMl = dailyHydration.reduce((sum, item) => sum + item.amountMl, 0);
    return dailyMeals.reduce(
      (summary, item) => ({
        kcal: summary.kcal + item.totalKcal,
        protein: summary.protein + (toNumber(item.totalProtein, 0) ?? 0),
        fiber: summary.fiber + (toNumber(item.totalFiber, 0) ?? 0),
        waterMl,
      }),
      { kcal: 0, protein: 0, fiber: 0, waterMl },
    );
  },

  async getMealRecommendations(_userId, selectedFoodIds) {
    return {
      suggestions: buildFoodSwapSuggestions(selectedFoodIds),
    };
  },
};
