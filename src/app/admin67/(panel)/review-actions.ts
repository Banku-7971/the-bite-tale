"use server";

import { revalidatePath } from "next/cache";
import { deleteReview } from "@/app/(site)/dish/actions";

// Form-safe wrapper (forms need void-returning actions).
export async function deleteReviewForm(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (id) await deleteReview({ id });
  revalidatePath("/admin67");
}
