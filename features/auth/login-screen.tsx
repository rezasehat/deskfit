"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Mail, PlayCircle } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateLoginInput } from "@/features/auth/service";
import { loginSchema } from "@/features/auth/validation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type LoginValues = typeof loginSchema._output;

export function LoginScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginLocal, state, startDemo } = useAppStore();
  const [error, setError] = useState("");
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: searchParams.get("demo") ? "rani.demo@deskfit.id" : "",
      password: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setError("");

    if (state.mode === "live") {
      const payload = validateLoginInput(values);
      const { error: authError } = await supabase!.auth.signInWithPassword({
        email: payload.email,
        password: payload.password ?? "",
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      router.push("/beranda");
      router.refresh();
      return;
    }

    const success = await loginLocal({ email: values.email, password: values.password });
    if (!success) {
      setError("Email belum ditemukan di mode demo. Coba email demo atau daftar dulu.");
      return;
    }

    router.push("/beranda");
  });

  return (
    <main className="app-gradient min-h-screen px-4 py-6">
      <div className="container-app mx-auto max-w-md space-y-4">
        <Card>
          <Badge className="mb-4 bg-secondary text-secondary-foreground">
            {state.mode === "live" ? "Supabase Auth aktif" : "Demo mode aktif"}
          </Badge>
          <h1 className="display-font text-3xl font-semibold">Masuk</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Lanjutkan ke dashboard, review mingguan, dan rencana 12 minggu Anda.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="nama@contoh.com"
                  className="pl-11"
                  {...form.register("email")}
                />
              </div>
              {form.formState.errors.email ? (
                <p className="mt-2 text-sm text-danger">{form.formState.errors.email.message}</p>
              ) : null}
            </div>
            {state.mode === "live" ? (
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimal 6 karakter"
                  {...form.register("password")}
                />
                {form.formState.errors.password ? (
                  <p className="mt-2 text-sm text-danger">
                    {form.formState.errors.password.message}
                  </p>
                ) : null}
              </div>
            ) : null}
            {error ? (
              <p className="flex items-center gap-2 rounded-2xl bg-danger/10 px-3 py-2 text-sm text-danger">
                <AlertCircle className="h-4 w-4" />
                {error}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Sedang masuk..." : "Masuk ke app"}
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between text-sm">
            <Link href="/auth/forgot-password" className="text-primary hover:underline">
              Lupa password?
            </Link>
            <Link href="/auth/register" className="text-primary hover:underline">
              Belum punya akun?
            </Link>
          </div>
        </Card>

        {state.mode !== "live" ? (
          <Card>
            <h2 className="font-semibold">Akses cepat demo</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Mode demo cocok untuk eksplorasi tanpa setup backend.
            </p>
            <div className="mt-4 grid gap-3">
              {state.profiles.slice(0, 3).map((profile) => (
                <Button
                  key={profile.id}
                  variant="outline"
                  className="justify-between"
                  onClick={async () => {
                    await startDemo(profile.id);
                    router.push("/beranda");
                  }}
                >
                  <span>{profile.name}</span>
                  <PlayCircle className="h-4 w-4" />
                </Button>
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
