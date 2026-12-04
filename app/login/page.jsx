import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import { BrandLogo } from "@/components/brand-logo";
import { ActionForm, Field } from "@/components/forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Masuk" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/dashboard");
  return (
    <main id="main" className="grid min-h-svh place-items-center bg-muted/40 p-6">
      <div className="w-full max-w-sm">
        <BrandLogo variant="stacked" className="mx-auto mb-6 h-auto w-40" />
        <Card>
          <CardHeader>
            <CardTitle><h1 className="text-xl">Masuk</h1></CardTitle>
            <CardDescription>Gunakan akun Admin atau Super Admin Anda.</CardDescription>
          </CardHeader>
          <CardContent className="[&_button[type=submit]]:w-full">
            <ActionForm action={login} label="Masuk">
              <Field label="Email" name="email" type="email" autoComplete="username" required maxLength={254} />
              <Field label="Kata sandi" name="password" type="password" autoComplete="current-password" required maxLength={128} />
            </ActionForm>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
