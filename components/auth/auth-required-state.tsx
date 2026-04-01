import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AuthRequiredState() {
  return (
    <Card className="text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <LockKeyhole className="h-6 w-6" />
      </div>
      <h2 className="display-font text-xl font-semibold">Mulai dulu dari halaman awal</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Pilih demo, daftar, atau lanjutkan onboarding agar coach bisa menyesuaikan
        rekomendasi dengan kondisi Anda.
      </p>
      <div className="mt-5 flex flex-col gap-3">
        <Button asChild>
          <Link href="/">Ke halaman awal</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/onboarding">Lanjut onboarding</Link>
        </Button>
      </div>
    </Card>
  );
}
