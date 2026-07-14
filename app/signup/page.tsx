import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignUpPage() {
  const session = await getSession();
  if (session?.user) redirect("/dashboard");
  return (
    <div className="container max-w-2xl py-10">
      <h1 className="text-3xl font-bold">Create your free account</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Takes about a minute. No credit card needed.
      </p>
      <div className="mt-8">
        <SignUpForm />
      </div>
    </div>
  );
}
