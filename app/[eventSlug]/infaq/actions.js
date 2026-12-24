"use server";

import sharp from "sharp";
import { createHash } from "node:crypto";
import { publicEvent } from "@/lib/public-registration.mjs";
import { withTransaction } from "@/lib/db.mjs";

export async function submitProof(slug, _, form) {
  const donor = String(form.get("donor") || "").trim();
  const amount = String(form.get("amount") || "");
  const file = form.get("proof");
  if (!donor || donor.length > 100 || !/^[1-9]\d{0,11}$/.test(amount))
    return { error: "Periksa nama pengirim dan nominal dalam rupiah." };
  const invalid = { error: "Gunakan foto JPG, PNG, atau WebP maksimal 2 MB dan 16 megapiksel." };
  if (!file?.size || file.size > 2097152) return invalid;
  const event = await publicEvent(slug);
  const closed = { error: "Pengiriman bukti tidak tersedia." };
  if (!event?.infaq) return closed;
  let image;
  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16000000 });
    if (!["jpeg", "png", "webp"].includes((await input.metadata()).format)) return invalid;
    image = await input.rotate().resize(1800, 1800, { fit: "inside", withoutEnlargement: true }).webp({ quality: 90 }).toBuffer();
    if (image.length > 2097152) return invalid;
  } catch { return invalid; }
  return withTransaction(async (db) => {
    const locked = await db.query(`select i.event_id from event_infaq i join events e on e.id=i.event_id
      where e.id=$1 and e.public_website_enabled and e.status in ('active','completed') for update of i`, [event.id]);
    if (!locked.rowCount) return closed;
    const recent = await db.query("select 1 from infaq_proofs where event_id=$1 and created_at > now()-interval '1 minute' limit 10", [event.id]);
    if (recent.rowCount >= 10) return { error: "Silakan coba lagi dalam satu menit." };
    await db.query(`insert into infaq_proofs(event_id,donor,amount,image,digest)
      values ($1,$2,$3,$4,$5) on conflict (event_id,digest) do nothing`,
      [event.id, donor, amount, image, createHash("sha256").update(image).digest("hex")]);
    return { success: true };
  });
}
