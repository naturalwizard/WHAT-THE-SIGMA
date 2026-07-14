"use client";

import { Mail } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

const ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: "That email and password don't match. Please try again.",
  EmailSignin: "We couldn't send the sign-in email. Please try again.",
  Verification: "That sign-in link expired or was already used. Request a new one below.",
  Default: "We couldn't sign you in. Please try again.",
};

export function SignInForm({
  callbackUrl,
  initialError,
  justRegistered,
}: {
  callbackUrl: string;
  initialError?: string;
  justRegistered?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(
    initialError ? (ERROR_MESSAGES[initialError] ?? ERROR_MESSAGES.Default) : null,
  );
  const [busy, setBusy] = React.useState<"password" | "email" | null>(null);

  async function handlePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy("password");
    const form = new FormData(e.currentTarget);
    const result = await signIn("credentials", {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      redirect: false,
    });
    setBusy(null);
    if (result?.error) {
      setError(ERROR_MESSAGES.CredentialsSignin);
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  async function handleMagicLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy("email");
    const form = new FormData(e.currentTarget);
    await signIn("email", {
      email: String(form.get("email") ?? ""),
      callbackUrl,
      redirect: true,
    });
    setBusy(null);
  }

  return (
    <div className="space-y-6">
      {justRegistered && (
        <Alert variant="success">
          <AlertDescription>
            Your account is ready - sign in below to continue.
          </AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Sign in with your password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="signin-email">Email address</Label>
              <Input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="signin-password">Password</Label>
              <Input
                id="signin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={busy !== null}>
              {busy === "password" ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-base text-muted-foreground">or, skip the password</span>
        <Separator className="flex-1" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            Email me a sign-in link
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleMagicLink} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="magic-email">Email address</Label>
              <Input
                id="magic-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>
            <Button
              type="submit"
              size="lg"
              variant="outline"
              className="w-full"
              disabled={busy !== null}
            >
              {busy === "email" ? "Sending…" : "Send me the link"}
            </Button>
            <p className="text-sm text-muted-foreground">
              We'll email you a one-time link that signs you in - nothing to
              remember.
            </p>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-base text-muted-foreground">
        New here?{" "}
        <a href="/signup" className="font-semibold text-primary underline">
          Create a free account
        </a>
      </p>
    </div>
  );
}
