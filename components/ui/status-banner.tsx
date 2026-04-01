import { CheckCircle2, AlertTriangle, Info, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const bannerStyles = {
  success: {
    icon: CheckCircle2,
    className: "border border-secondary/70 bg-secondary/60 text-secondary-foreground",
  },
  warning: {
    icon: AlertTriangle,
    className: "border border-warning/25 bg-warning/10 text-warning",
  },
  info: {
    icon: Info,
    className: "border border-border bg-card text-foreground",
  },
  highlight: {
    icon: Sparkles,
    className: "border border-accent/60 bg-accent/35 text-accent-foreground",
  },
} as const;

export function StatusBanner({
  tone = "info",
  title,
  description,
  className,
}: {
  tone?: keyof typeof bannerStyles;
  title: string;
  description: string;
  className?: string;
}) {
  const config = bannerStyles[tone];
  const Icon = config.icon;

  return (
    <div className={cn("rounded-[1.2rem] p-4", config.className, className)}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-sm leading-6 opacity-90">{description}</p>
        </div>
      </div>
    </div>
  );
}
