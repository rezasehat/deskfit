import { Skeleton } from "@/components/ui/skeleton";

export function AppLoadingScreen({ message }: { message: string }) {
  return (
    <main className="app-gradient min-h-screen px-4 py-6">
      <div className="container-app mx-auto max-w-md space-y-4">
        <div className="glass-card rounded-[2rem] p-5">
          <Skeleton className="mb-4 h-14 w-14 rounded-full" />
          <Skeleton className="mb-3 h-8 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-4/5" />
          <p className="mt-6 text-sm text-muted-foreground">{message}</p>
        </div>
        <Skeleton className="h-32 w-full rounded-[1.5rem]" />
        <Skeleton className="h-32 w-full rounded-[1.5rem]" />
      </div>
    </main>
  );
}
