import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  helper,
  className,
  action,
  progress,
}: {
  label: string;
  value: string;
  helper?: string;
  className?: string;
  action?: React.ReactNode;
  progress?: number;
}) {
  return (
    <Card className={cn("space-y-3 p-4", className)}>
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="display-font text-[1.75rem] font-semibold leading-none">{value}</p>
      {helper ? <p className="min-h-10 text-sm leading-5 text-muted-foreground">{helper}</p> : null}
      {typeof progress === "number" ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      ) : null}
      {action ? <div>{action}</div> : null}
    </Card>
  );
}
