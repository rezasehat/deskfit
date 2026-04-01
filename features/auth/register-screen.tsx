"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateRegisterInput } from "@/features/auth/service";
import { registerSchema } from "@/features/auth/validation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type RegisterValues = typeof registerSchema._output;

export function RegisterScreen() {
  const router = useRouter();
  const { createLocalUser, state } = useAppStore();
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setSuccessMessage("");
    setErrorMessage("");

    if (state.mode === "live" && (window as Window | undefined) && supabase) {
      const payload = validateRegisterInput(values);
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            full_name: payload.name,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data.user && values.password && values.email && values.name && data.session) {
        router.push("/onboarding");
        router.refresh();
        return;
      }

      setSuccessMessage(
        "Akun berhasil dibuat. Cek email Anda bila konfirmasi diaktifkan, lalu lanjut masuk.",
      );
      return;
    }

    await createLocalUser(values);
    router.push("/onboarding");
  });

  return (
    <main className="app-gradient min-h-screen px-4 py-6">
      <div className="container-app mx-auto max-w-md space-y-4">
        <Card>
          <Badge className="mb-4 bg-accent text-accent-foreground">
            {supabase ? "Buat akun Supabase" : "Demo onboarding mode"}
          </Badge>
          <h1 className="display-font text-3xl font-semibold">Buat akun</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Isi sedikit dulu, lalu DeskFit Coach akan menyusun jalur awal yang aman
            untuk Anda.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <Label htmlFor="name">Nama</Label>
              <Input id="name" placeholder="Contoh: Dita" {...form.register("name")} />
              {form.formState.errors.name ? (
                <p className="mt-2 text-sm text-danger">{form.formState.errors.name.message}</p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="nama@contoh.com" {...form.register("email")} />
              {form.formState.errors.email ? (
                <p className="mt-2 text-sm text-danger">{form.formState.errors.email.message}</p>
              ) : null}
            </div>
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
            {successMessage ? (
              <p className="rounded-2xl bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
                {successMessage}
              </p>
            ) : null}
            {errorMessage ? (
              <p className="rounded-2xl bg-danger/10 px-3 py-2 text-sm text-danger">
                {errorMessage}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              <UserPlus className="h-4 w-4" />
              {form.formState.isSubmitting ? "Sedang membuat akun..." : "Lanjut onboarding"}
            </Button>
          </form>

          <p className="mt-4 text-sm text-muted-foreground">
            Dengan lanjut, Anda memahami bahwa app ini bukan alat diagnosis medis dan
            tetap perlu konsultasi profesional bila ada red flag kesehatan.
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold">Sudah punya akun?</h2>
              <p className="text-sm text-muted-foreground">
                Masuk untuk melanjutkan progres, review, dan log harian Anda.
              </p>
            </div>
            <Button asChild variant="ghost">
              <Link href="/auth/login">Login</Link>
            </Button>
          </div>
        </Card>
      </div>
    </main>
  );
}
