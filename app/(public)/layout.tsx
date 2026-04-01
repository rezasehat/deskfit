import { AppStoreProvider } from "@/components/providers/app-store-provider";
import { getServerAppContext } from "@/lib/auth/app-context";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getServerAppContext({ publicView: true });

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
