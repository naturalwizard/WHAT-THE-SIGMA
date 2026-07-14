import { PhoneCall } from "lucide-react";
import type { Metadata } from "next";
import { submitConciergeRequest } from "@/actions/concierge";
import { Flash } from "@/components/flash";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Talk to a person" };
export const dynamic = "force-dynamic";

export default async function ConciergePage({
  searchParams,
}: {
  searchParams: { error?: string; sent?: string };
}) {
  const user = await getCurrentUser();

  return (
    <div className="container max-w-2xl py-12">
      <div className="flex items-center gap-3">
        <PhoneCall className="h-10 w-10 text-primary" aria-hidden="true" />
        <div>
          <h1 className="text-3xl font-bold">Talk to a real person</h1>
          <p className="text-lg text-muted-foreground">
            Free, no obligation, no sales pitch.
          </p>
        </div>
      </div>

      <p className="mt-5 text-lg leading-relaxed">
        Selling the business you built - or buying your first one - raises a
        hundred questions. Tell us what's on your mind and a member of our
        concierge team will call or email you within one business day.
      </p>

      <div className="mt-6">
        <Flash
          error={searchParams.error}
          success={
            searchParams.sent === "1"
              ? "Got it - we'll be in touch within one business day."
              : undefined
          }
        />
      </div>

      <Card className="mt-6">
        <CardContent className="p-6">
          <form action={submitConciergeRequest} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Your name</Label>
                <Input
                  id="name"
                  name="name"
                  required
                  autoComplete="name"
                  defaultValue={user?.name ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  defaultValue={user?.email ?? ""}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone (if you'd like a call)</Label>
                <Input id="phone" name="phone" type="tel" autoComplete="tel" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="topic">What's this about?</Label>
                <Select id="topic" name="topic" defaultValue="Selling my business">
                  <option>Selling my business</option>
                  <option>Buying a business</option>
                  <option>Seller financing questions</option>
                  <option>Help with my listing</option>
                  <option>Something else</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="message">Tell us a bit more</Label>
              <Textarea
                id="message"
                name="message"
                required
                placeholder="e.g. I've run my plumbing company for 28 years and want to retire next spring. I don't know where to start."
              />
            </div>
            <Button type="submit" size="lg" className="w-full">
              Request my free call
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
