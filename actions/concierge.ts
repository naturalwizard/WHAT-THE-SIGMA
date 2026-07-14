"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { adminEmail } from "@/lib/config";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { conciergeConfirmEmail } from "@/lib/email/templates";
import { rateLimit } from "@/lib/rate-limit";
import { conciergeSchema } from "@/lib/validation";

/** "Talk to a person" form - open to signed-out visitors too. */
export async function submitConciergeRequest(formData: FormData): Promise<void> {
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = rateLimit(`concierge:${ip}`, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    redirect(`/concierge?error=Too+many+requests.+Please+try+again+later.`);
  }

  const parsed = conciergeSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    topic: formData.get("topic"),
    message: formData.get("message"),
  });
  if (!parsed.success) {
    redirect(`/concierge?error=Please+fill+in+your+name,+email,+and+message`);
  }

  const user = await getCurrentUser();
  await prisma.conciergeRequest.create({
    data: {
      userId: user?.id,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      topic: parsed.data.topic,
      message: parsed.data.message,
    },
  });

  await sendEmail(conciergeConfirmEmail(parsed.data.email, parsed.data.name));
  await sendEmail({
    to: adminEmail(),
    subject: `Concierge request: ${parsed.data.topic}`,
    text: `${parsed.data.name} (${parsed.data.email}${parsed.data.phone ? `, ${parsed.data.phone}` : ""}) asked for help:\n\n${parsed.data.message}`,
  });
  redirect(`/concierge?sent=1`);
}
