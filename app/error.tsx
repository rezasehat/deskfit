"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="app-gradient flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-card w-full max-w-md rounded-[2rem] p-6 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h1 className="display-font text-2xl font-semibold">Ada kendala teknis</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Tenang, data demo Anda tidak hilang. Coba muat ulang layar atau kembali ke
          beranda.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button onClick={reset}>Coba lagi</Button>
          <Button asChild variant="ghost">
            <Link href="/">Kembali ke awal</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
