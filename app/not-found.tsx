import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container max-w-xl py-20 text-center">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        That page doesn't exist, or you don't have access to it.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild>
          <Link href="/">Go home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/listings">Browse businesses</Link>
        </Button>
      </div>
    </div>
  );
}
