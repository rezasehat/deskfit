"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, PlayCircle, ShieldCheck, Sparkles } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function WelcomeScreen() {
  const router = useRouter();
  const { activeProfile, state, startDemo } = useAppStore();
  const demoEnabled = state.mode !== "live";

  const handleStartDemo = async (userId?: string) => {
    await startDemo(userId);
    router.push("/beranda");
  };

  return (
    <main className="app-gradient min-h-screen px-4 py-6">
      <div className="container-app mx-auto flex min-h-[calc(100vh-3rem)] max-w-md flex-col gap-5">
        <Card className="animate-fade-up overflow-hidden rounded-[2.25rem] p-5">
          <div className="mb-6 flex items-center gap-3">
            <Image src="/logo-mark.svg" alt="DeskFit Coach" width={54} height={54} priority />
            <div>
              <Badge className="mb-2 bg-secondary text-secondary-foreground">DeskFit Coach</Badge>
              <p className="text-sm text-muted-foreground">
                Pendamping diet dan olahraga untuk pekerja yang banyak duduk
              </p>
            </div>
          </div>

          <h1 className="display-font text-[2.2rem] font-semibold leading-tight text-balance">
            Mulai dari langkah kecil yang aman dan realistis.
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Dirancang untuk pekerja kantor, freelancer, dan remote worker yang ingin
            makan lebih rapi, lebih sering bergerak, dan pelan-pelan naik ke latihan
            yang sesuai kondisi tubuh.
          </p>

          <div className="mt-6 grid gap-3">
            <Button asChild size="lg">
              <Link href={activeProfile ? "/beranda" : "/auth/register"}>
                {activeProfile ? "Lanjutkan perjalanan Anda" : "Mulai"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            {demoEnabled ? (
              <Button variant="secondary" size="lg" onClick={() => void handleStartDemo()}>
                <PlayCircle className="h-4 w-4" />
                Coba Demo
              </Button>
            ) : null}
            <div className="flex gap-3">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/auth/login">Login</Link>
              </Button>
              <Button asChild variant="ghost" className="flex-1">
                <Link href="/auth/register">Register</Link>
              </Button>
            </div>
          </div>
        </Card>

        <Card className="grid gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-accent p-3 text-accent-foreground">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold">Coach yang simpel di permukaan</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Dashboard ringkas, tapi rekomendasi disesuaikan dengan berat badan,
                durasi duduk, nyeri, kesiapan latihan, dan recovery Anda.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-secondary p-3 text-secondary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold">Bukan aplikasi diagnosis medis</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Kami menyaring red flag saat onboarding dan otomatis menurunkan intensitas
                bila kondisi Anda butuh jalur yang lebih aman.
              </p>
            </div>
          </div>
        </Card>

        {demoEnabled ? (
          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Persona demo</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Coba tiga skenario pengguna untuk melihat engine rekomendasi bekerja.
                </p>
              </div>
              <Badge>{state.profiles.length} profil</Badge>
            </div>
            <div className="mt-4 grid gap-3">
              {state.profiles.slice(0, 3).map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  className="rounded-[1.25rem] border border-border bg-card p-4 text-left hover:bg-muted"
                  onClick={() => void handleStartDemo(profile.id)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{profile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {profile.id === "demo-adit"
                          ? "Desk worker overweight dengan akses gym"
                          : profile.id === "demo-maya"
                            ? "Creator sedentary yang fokus energi dan mobilitas"
                            : "Sedentary beginner dengan nyeri lutut"}
                      </p>
                    </div>
                    <Badge className="bg-muted text-foreground">{profile.generatedPlan.workoutTrackLabel}</Badge>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
