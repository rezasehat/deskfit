import Link from "next/link";
import { MailQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ForgotPasswordScreen() {
  return (
    <main className="app-gradient min-h-screen px-4 py-6">
      <div className="container-app mx-auto max-w-md">
        <Card className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <MailQuestion className="h-6 w-6" />
          </div>
          <h1 className="display-font text-2xl font-semibold">Reset password</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Placeholder MVP: alur reset password Supabase tinggal dihubungkan ke email
            recovery. Untuk saat ini, gunakan demo mode atau buat akun lokal baru.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button asChild>
              <Link href="/auth/login">Kembali ke login</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/">Ke halaman awal</Link>
            </Button>
          </div>
        </Card>
      </div>
    </main>
  );
}
