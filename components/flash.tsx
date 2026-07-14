import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** One-shot success/error banners driven by query params after redirects. */
export function Flash({
  error,
  success,
}: {
  error?: string | string[] | null;
  success?: string | null;
}) {
  const errorText = Array.isArray(error) ? error[0] : error;
  if (!errorText && !success) return null;
  return (
    <div className="space-y-3">
      {errorText ? (
        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" className="h-5 w-5" />
          <AlertTitle>Something needs your attention</AlertTitle>
          <AlertDescription>{errorText}</AlertDescription>
        </Alert>
      ) : null}
      {success ? (
        <Alert variant="success">
          <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
          <AlertTitle>{success}</AlertTitle>
        </Alert>
      ) : null}
    </div>
  );
}
