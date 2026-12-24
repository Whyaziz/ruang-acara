"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { addPublicRegistration } from "@/lib/public-registration.mjs";
import { normalizeRegistrationPhone } from "@/lib/registration-phone.mjs";
import { confirmRegistration } from "@/lib/whatsapp-registration.mjs";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().max(32).transform(normalizeRegistrationPhone).pipe(z.string()),
  email: z.string().trim().max(254).pipe(z.union([z.literal(""), z.email()]))
    .transform((value) => value.toLowerCase() || "-"),
  address: z.string().trim().min(3).max(800).refine((value) => value !== "-"),
  referral: z.string().trim().min(2).max(120),
});

export async function registerParticipant(eventId, _, form) {
  if (form.get("website")) return { error: "Pendaftaran gagal. Muat ulang halaman dan coba lagi." };
  const parsed = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((key) => [key, form.get(key) ?? ""])));
  if (!parsed.success) {
    if (parsed.error.issues.some((issue) => issue.path[0] === "phone")) {
      return { error: "Periksa nomor WhatsApp. Gunakan nomor Indonesia seperti 0812 3456 7890 atau sertakan kode negara untuk nomor luar negeri." };
    }
    if (parsed.error.issues.some((issue) => issue.path[0] === "email")) {
      return { error: "Masukkan alamat email yang valid atau kosongkan kolom email." };
    }
    return { error: "Periksa kembali nama, alamat, dan nama pemberi referal." };
  }

  const { event, participantId, error } = await addPublicRegistration(eventId, parsed.data);
  if (error) return { error };
  if (event.whatsapp_confirm_registration) {
    after(async () => {
      try {
        await confirmRegistration(event, participantId);
      } catch (error) {
        console.error("Konfirmasi pendaftaran publik gagal diproses.", error.code ?? error.name);
      }
    });
  }
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/participants`);
  revalidatePath("/dashboard");
  return { success: true };
}

