import "dotenv/config";

import { listRecentMedia } from "@/db/repositories/media.repository";
import { getConnectionsForOwners, getLatestConnection } from "@/db/repositories/storage.repository";
import { getStorageProvider } from "@/lib/storage";
import { getAppMode, isGoogleDriveConfigured } from "@/lib/runtime";

async function main() {
  const mode = getAppMode();
  const provider = getStorageProvider();
  const connection = await getLatestConnection();

  console.log("DeskFit Coach storage check");
  console.log(`Mode: ${mode}`);
  console.log(`Google configured: ${isGoogleDriveConfigured() ? "yes" : "no"}`);
  console.log(`Provider adapter: ${provider.provider}`);

  if (!connection) {
    console.log("No storage connection record found.");
    return;
  }

  const owners = await getConnectionsForOwners([connection.ownerAppUserId]);
  console.log(`Connection status: ${connection.status}`);
  console.log(`Owner app user: ${connection.ownerAppUserId}`);
  console.log(`Google account: ${connection.googleAccountEmail}`);
  console.log(`Root folder id: ${connection.rootFolderId ?? "not-created"}`);
  console.log(`Known owner rows: ${owners.length}`);

  const health = await provider
    .getOrCreateRootFolder(connection)
    .then((rootFolderId) => ({
      ok: true,
      message: "Root folder tersedia dan koneksi storage bisa dipakai.",
      checkedAt: new Date().toISOString(),
      rootFolderExists: Boolean(rootFolderId),
      tokenRefreshOk: true,
      testUploadOk: false,
    }))
    .catch((error) => ({
      ok: false,
      message: error instanceof Error ? error.message : "Unknown storage error.",
      checkedAt: new Date().toISOString(),
      rootFolderExists: Boolean(connection.rootFolderId),
      tokenRefreshOk: false,
      testUploadOk: false,
    }));

  console.log(`Health ok: ${health.ok ? "yes" : "no"}`);
  console.log(`Health message: ${health.message}`);
  console.log(`Checked at: ${health.checkedAt}`);

  const recentAssets = await listRecentMedia(5);
  console.log(`Recent media sample size: ${recentAssets.length}`);

  for (const asset of recentAssets) {
    try {
      const file = await provider.getFileMetadata({
        connection,
        fileId: asset.driveFileId,
      });

      if (!file || file.trashed) {
        console.log(`Asset ${asset.id}: missing from provider`);
      } else {
        console.log(`Asset ${asset.id}: ok (${file.name})`);
      }
    } catch (error) {
      console.log(
        `Asset ${asset.id}: check failed (${error instanceof Error ? error.message : "unknown"})`,
      );
    }
  }
}

main().catch((error) => {
  console.error("Storage check failed.");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
