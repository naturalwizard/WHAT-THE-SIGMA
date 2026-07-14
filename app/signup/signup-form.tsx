"use client";

import { Search, Store } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { registerUser } from "@/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function SignUpForm() {
  const router = useRouter();
  const [role, setRole] = React.useState<"SELLER" | "BUYER">("SELLER");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "");
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    const result = await registerUser({ name, email, password, role });
    if (!result.ok) {
      setError(result.error ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }

    const signInResult = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    if (signInResult?.error) {
      router.push("/signin?registered=1");
      return;
    }
    router.push(role === "SELLER" ? "/sell" : "/listings");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <fieldset>
        <legend className="text-lg font-semibold">What brings you here?</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(
            [
              {
                value: "SELLER",
                icon: Store,
                title: "I'm selling my business",
                text: "Create a private listing and meet serious buyers.",
              },
              {
                value: "BUYER",
                icon: Search,
                title: "I'm looking to buy",
                text: "Browse verified local businesses for sale.",
              },
            ] as const
          ).map((option) => (
            <Card
              key={option.value}
              className={cn(
                "cursor-pointer border-2 transition-colors",
                role === option.value
                  ? "border-primary bg-primary/5"
                  : "hover:border-primary/40",
              )}
            >
              <label className="block cursor-pointer">
                <CardContent className="flex items-start gap-3 p-4">
                  <input
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={role === option.value}
                    onChange={() => setRole(option.value)}
                    className="mt-1.5 h-5 w-5 accent-[hsl(174,65%,20%)]"
                  />
                  <span>
                    <span className="flex items-center gap-2 text-base font-semibold">
                      <option.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                      {option.title}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {option.text}
                    </span>
                  </span>
                </CardContent>
              </label>
            </Card>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="name">Your full name</Label>
        <Input id="name" name="name" autoComplete="name" required minLength={2} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Choose a password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <p className="text-sm text-muted-foreground">At least 8 characters.</p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? "Creating your account…" : "Create my account"}
      </Button>
      <p className="text-center text-base text-muted-foreground">
        Already have an account?{" "}
        <a href="/signin" className="font-semibold text-primary underline">
          Sign in
        </a>
      </p>
    </form>
  );
}
