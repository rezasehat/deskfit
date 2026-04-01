import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "glass-card rounded-[1.4rem] p-4 sm:rounded-[1.6rem] sm:p-5",
        className,
      )}
    >
      {children}
    </div>
  );
}
