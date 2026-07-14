"use client";

import { LocateFixed } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";

/**
 * Fills hidden lat/lng inputs in the surrounding search form using the
 * browser's geolocation, enabling "within X miles of me" filtering.
 */
export function UseMyLocation({
  defaultLat,
  defaultLng,
}: {
  defaultLat?: string;
  defaultLng?: string;
}) {
  const latRef = React.useRef<HTMLInputElement>(null);
  const lngRef = React.useRef<HTMLInputElement>(null);
  const [status, setStatus] = React.useState<string | null>(
    defaultLat && defaultLng ? "Using your location" : null,
  );

  const locate = () => {
    if (!navigator.geolocation) {
      setStatus("Location is not available in this browser");
      return;
    }
    setStatus("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (latRef.current) latRef.current.value = pos.coords.latitude.toFixed(4);
        if (lngRef.current) lngRef.current.value = pos.coords.longitude.toFixed(4);
        setStatus("Using your location - press Search");
      },
      () => setStatus("We couldn't get your location"),
      { timeout: 10_000 },
    );
  };

  return (
    <div>
      <input ref={latRef} type="hidden" name="lat" defaultValue={defaultLat} />
      <input ref={lngRef} type="hidden" name="lng" defaultValue={defaultLng} />
      <Button type="button" variant="outline" size="sm" onClick={locate}>
        <LocateFixed aria-hidden="true" /> Use my location
      </Button>
      {status && (
        <p aria-live="polite" className="mt-1 text-sm text-muted-foreground">
          {status}
        </p>
      )}
    </div>
  );
}
