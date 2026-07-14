import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Check your email" };

export default function VerifyRequestPage() {
  return (
    <div className="container max-w-xl py-16 text-center">
      <MailCheck className="mx-auto h-16 w-16 text-primary" aria-hidden="true" />
      <h1 className="mt-6 text-3xl font-bold">Check your email</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
        We sent you a sign-in link. Open the email and click the button to
        sign in - the link works once and expires in 24 hours.
      </p>
      <p className="mt-4 text-base text-muted-foreground">
        Don't see it? Check your spam folder, or{" "}
        <Link href="/signin" className="font-semibold text-primary underline">
          request a new link
        </Link>
        .
      </p>
    </div>
  );
}
