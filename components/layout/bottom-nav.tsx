"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, Home, Salad, TrendingUp, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/beranda", label: "Beranda", icon: Home },
  { href: "/makan", label: "Makan", icon: Salad },
  { href: "/latihan", label: "Latihan", icon: Dumbbell },
  { href: "/progres", label: "Progres", icon: TrendingUp },
  { href: "/profil", label: "Profil", icon: UserRound },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-3xl px-3 pb-3 sm:px-4 sm:pb-4"
    >
      <div className="glass-card safe-area-pb flex items-center justify-between rounded-[1.6rem] px-2 py-2 sm:rounded-[2rem] sm:px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[1.1rem] px-1.5 py-2 text-[11px] font-medium sm:px-2 sm:text-xs",
                active
                  ? "bg-primary/95 text-primary-foreground shadow-[0_10px_24px_rgba(180,83,9,0.18)]"
                  : "text-muted-foreground hover:bg-muted/80",
              )}
            >
              <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
