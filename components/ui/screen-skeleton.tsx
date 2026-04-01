import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function ScreenSkeleton() {
  return (
    <div className="space-y-4">
      <Card>
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="mt-4 h-9 w-2/3" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-4/5" />
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-32 rounded-[1.4rem]" />
        <Skeleton className="h-32 rounded-[1.4rem]" />
        <Skeleton className="h-32 rounded-[1.4rem]" />
        <Skeleton className="h-32 rounded-[1.4rem]" />
      </div>
      <Skeleton className="h-52 rounded-[1.4rem]" />
      <Skeleton className="h-64 rounded-[1.4rem]" />
    </div>
  );
}
