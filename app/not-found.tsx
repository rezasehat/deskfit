import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="app-gradient flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-card w-full max-w-md rounded-[2rem] p-6 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Compass className="h-8 w-8" />
        </div>
        <h1 className="display-font text-2xl font-semibold">Halaman tidak ditemukan</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Mari kembali ke layar utama dan lanjutkan langkah kecil Anda hari ini.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">Ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
