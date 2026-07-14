import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: { callbackUrl?: string; error?: string; registered?: string };
}) {
  const session = await getSession();
  if (session?.user) redirect(searchParams.callbackUrl ?? "/dashboard");
  return (
    <div className="container max-w-xl py-10">
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Sign in with your password, or have a one-time sign-in link emailed to
        you - whichever is easier.
      </p>
      <div className="mt-8">
        <SignInForm
          callbackUrl={searchParams.callbackUrl ?? "/dashboard"}
          initialError={searchParams.error}
          justRegistered={searchParams.registered === "1"}
        />
      </div>
    </div>
  );
}
