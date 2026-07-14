"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { savedSearchSchema } from "@/lib/validation";

/** Save the current search filters so we can email new matches. */
export async function createSavedSearch(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = savedSearchSchema.safeParse({
    name: formData.get("name"),
    params: formData.get("params"),
  });
  if (!parsed.success) {
    redirect(`/listings?error=Please+name+your+saved+search`);
  }

  let params: Record<string, string> = {};
  try {
    const url = new URLSearchParams(parsed.data.params);
    for (const [k, v] of url.entries()) {
      if (v && k !== "error") params[k] = v;
    }
  } catch {
    params = {};
  }

  const count = await prisma.savedSearch.count({ where: { userId: user.id } });
  if (count >= 20) {
    redirect(`/listings?error=You+can+save+up+to+20+searches`);
  }

  await prisma.savedSearch.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      params,
      lastAlertAt: new Date(),
    },
  });
  revalidatePath("/dashboard");
  redirect(`/listings?${parsed.data.params ? `${parsed.data.params}&` : ""}savedSearch=1`);
}

export async function deleteSavedSearch(searchId: string): Promise<void> {
  const user = await requireUser();
  await prisma.savedSearch.deleteMany({
    where: { id: searchId, userId: user.id },
  });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
