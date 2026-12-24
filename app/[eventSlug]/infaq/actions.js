"use server";

import sharp from "sharp";
import { createHash } from "node:crypto";
import { publicEvent } from "@/lib/public-registration.mjs";
import { query, withTransaction } from "@/lib/db.mjs";
import { after } from "next/server";
import { normalizeRegistrationPhone } from "@/lib/registration-phone.mjs";
import { resolveGowaSender, submitGowaMessage } from "@/lib/gowa.mjs";

async function notify(id) {
  const { rows: [p] } = await query(`update infaq_proofs p set whatsapp_status='processing'
    from events e where p.id=$1 and p.event_id=e.id and p.whatsapp_status='queued'
    returning p.donor,p.whatsapp_phone,e.whatsapp_contact_phone,e.name,e.public_slug`, [id]);
  if (!p) return;
  const title = p.public_slug === "ngopi-sukses-vol-2" ? "NGOPI SUKSES" : p.name;
  const message = [
    `Assalamu’alaikum Mas *${p.donor.replace(/[\r\n*]/g, " ")}* 😊`,
    "Alhamdulillah, bukti infaq Anda telah kami terima.",
    `Terima kasih atas kebaikan dan dukungannya terhadap keberlangsungan acara *${title}*.`,
    "Semoga Allah membalas setiap kebaikan dengan pahala yang berlipat, memberikan keberkahan dalam usaha, melapangkan rezeki, serta memudahkan setiap urusan. Aamiin. 🤲",
    "Jazakumullahu khairan katsiran.",
    `Salam hangat,\n*Panitia ${title}*`,
  ].join("\n\n");
  let result = { status: "unavailable" };
  try {
    const { config } = await resolveGowaSender(p.whatsapp_contact_phone);
    if (config) result = await submitGowaMessage(config, p.whatsapp_phone, message);
  } catch { result = { status: "unknown" }; }
  await query("update infaq_proofs set whatsapp_status=$2,whatsapp_message_id=$3 where id=$1", [id,result.status,result.id ?? null]);
}

export async function submitProof(slug, _, form) {
  const donor = String(form.get("donor") || "").trim();
  const amount = String(form.get("amount") || "");
  const file = form.get("proof");
  const raw = String(form.get("phone") || "").trim();
  const phone = raw && raw.length <= 32 ? normalizeRegistrationPhone(raw) : null;
  if (raw && !phone) return { error: "Periksa nomor WhatsApp Anda." };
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
  const result = await withTransaction(async (db) => {
    const locked = await db.query(`select i.event_id from event_infaq i join events e on e.id=i.event_id
      where e.id=$1 and e.public_website_enabled and e.status in ('active','completed') for update of i`, [event.id]);
    if (!locked.rowCount) return closed;
    const recent = await db.query("select 1 from infaq_proofs where event_id=$1 and created_at > now()-interval '1 minute' limit 10", [event.id]);
    if (recent.rowCount >= 10) return { error: "Silakan coba lagi dalam satu menit." };
    const { rows: [proof] } = await db.query(`insert into infaq_proofs(event_id,donor,amount,image,digest,whatsapp_phone,whatsapp_status)
      values ($1,$2,$3,$4,$5,$6,case when $6::text is null then null
        when exists(select 1 from infaq_proofs where event_id=$1 and whatsapp_phone=$6 and created_at>now()-interval '5 minutes')
        then 'limited' else 'queued' end) on conflict (event_id,digest) do nothing returning id,whatsapp_status`,
      [event.id, donor, amount, image, createHash("sha256").update(image).digest("hex"),phone]);
    return { id: proof?.whatsapp_status === "queued" ? proof.id : null };
  });
  if (result.error) return result;
  if (result.id) after(() => notify(result.id));
  return { success: true };
}
