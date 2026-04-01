import "server-only";

import { googleDriveProvider } from "@/lib/storage/google-drive";
import { mockStorageProvider } from "@/lib/storage/mock";
import { isGoogleDriveConfigured, isLiveMode } from "@/lib/runtime";

export function getStorageProvider() {
  return isLiveMode() && isGoogleDriveConfigured()
    ? googleDriveProvider
    : mockStorageProvider;
}

export { googleDriveProvider, mockStorageProvider };
