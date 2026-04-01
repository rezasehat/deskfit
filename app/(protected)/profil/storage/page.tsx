import { AppShell } from "@/components/layout/app-shell";
import { requireAdminUser } from "@/lib/auth/guards";
import { getStorageStatusQuery } from "@/features/storage/queries";
import { StorageSettingsScreen } from "@/features/storage/storage-settings-screen";

export const dynamic = "force-dynamic";

export default async function StorageSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminUser();
  const [status, params] = await Promise.all([getStorageStatusQuery(), searchParams]);
  const flash = typeof params.storage === "string" ? params.storage : null;

  return (
    <AppShell>
      <StorageSettingsScreen initialStatus={status} flash={flash} />
    </AppShell>
  );
}
