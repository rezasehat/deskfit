import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ScreenShell({
  eyebrow,
  title,
  description,
  children,
  className,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}) {
  return (
    <main className={cn("container-app min-h-screen px-4 pb-28 pt-4 sm:pt-5", className)}>
      <header className="animate-fade-up mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? (
            <Badge className="mb-3 bg-accent text-accent-foreground">{eyebrow}</Badge>
          ) : null}
          <h1 className="display-font text-[1.75rem] font-semibold leading-tight text-balance sm:text-[1.95rem]">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0 self-start">{actions}</div> : null}
      </header>
      <div className="space-y-4">{children}</div>
    </main>
  );
}
