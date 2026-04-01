import { createDemoState } from "@/data/demo";
import type { AppState } from "@/types";

declare global {
  var __deskfitMockState: AppState | undefined;
}

function cloneState(state: AppState) {
  return JSON.parse(JSON.stringify(state)) as AppState;
}

export function getMockState() {
  if (!globalThis.__deskfitMockState) {
    globalThis.__deskfitMockState = createDemoState();
  }

  return globalThis.__deskfitMockState;
}

export function readMockState() {
  return cloneState(getMockState());
}

export function writeMockState(nextState: AppState) {
  globalThis.__deskfitMockState = cloneState(nextState);
  return readMockState();
}

export function updateMockState(
  updater: (current: AppState) => AppState,
) {
  const current = readMockState();
  const nextState = updater(current);
  return writeMockState(nextState);
}
