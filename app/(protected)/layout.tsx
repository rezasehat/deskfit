import { AppStoreProvider } from "@/components/providers/app-store-provider";
import { getServerAppContext } from "@/lib/auth/app-context";
import { getAppMode } from "@/lib/runtime";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getServerAppContext({
    requireAuth: getAppMode() === "live",
  });

  return (
    <AppStoreProvider
      initialState={context.state}
      initialAppUser={context.appUser}
      initialMode={context.mode}
    >
      {children}
    </AppStoreProvider>
  );
}
