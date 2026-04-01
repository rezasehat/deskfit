import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getServerAppContext } from "@/lib/auth/app-context";
import { getAppMode } from "@/lib/runtime";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getServerAppContext({
    requireAuth: getAppMode() === "live",
  });

  if (context.appUser && !context.appUser.onboardingCompleted) {
    redirect("/onboarding");
  }

  return <AppShell>{children}</AppShell>;
}
