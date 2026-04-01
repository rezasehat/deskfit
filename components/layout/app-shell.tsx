import { DemoBanner } from "@/components/layout/demo-banner";
import { BottomNav } from "@/components/layout/bottom-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-gradient min-h-screen">
      <DemoBanner />
      {children}
      <BottomNav />
    </div>
  );
}
