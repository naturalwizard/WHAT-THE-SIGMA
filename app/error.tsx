"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container max-w-xl py-20 text-center">
      <h1 className="text-4xl font-bold">Something went wrong</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Sorry about that - it's on our side, not yours. Try again, and if it
        keeps happening, use the "Talk to a person" link in the footer.
      </p>
      <div className="mt-8">
        <Button onClick={() => reset()} size="lg">
          Try again
        </Button>
      </div>
      {error.digest && (
        <p className="mt-6 text-sm text-muted-foreground">
          Error reference: {error.digest}
        </p>
      )}
    </div>
  );
}
