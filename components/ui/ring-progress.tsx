import { cn } from "@/lib/utils";

export function RingProgress({
  value,
  label,
  helper,
  className,
}: {
  value: number;
  label: string;
  helper?: string;
  className?: string;
}) {
  const normalized = Math.max(0, Math.min(100, value));
  const circumference = 2 * Math.PI * 34;
  const offset = circumference - (normalized / 100) * circumference;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative h-20 w-20">
        <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
          <circle cx="40" cy="40" r="34" className="fill-none stroke-muted" strokeWidth="8" />
          <circle
            cx="40"
            cy="40"
            r="34"
            className="fill-none stroke-primary"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
          {normalized}%
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold">{label}</p>
        {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
      </div>
    </div>
  );
}
