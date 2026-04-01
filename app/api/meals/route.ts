import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireApiAppUser } from "@/app/api/_helpers";
import {
  addMealLogForUser,
  deleteMealLogForUser,
  updateMealLogForUser,
} from "@/features/meals/service";

export async function POST(request: NextRequest) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const result = await addMealLogForUser(appUser.id, await request.json());
  return jsonOk(result);
}

export async function PATCH(request: NextRequest) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const payload = await request.json();
  if (!payload.mealLogId) {
    return jsonError("mealLogId wajib dikirim.");
  }

  const state = await updateMealLogForUser(appUser.id, payload.mealLogId, payload);
  return jsonOk({ state });
}

export async function DELETE(request: NextRequest) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const payload = await request.json().catch(() => ({}));
  if (!payload.mealLogId) {
    return jsonError("mealLogId wajib dikirim.");
  }

  const state = await deleteMealLogForUser(appUser.id, payload.mealLogId);
  return jsonOk({ state });
}
