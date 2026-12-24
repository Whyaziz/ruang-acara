"use server";

import { z } from "zod";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSession, deleteSession, digest, requireSuperAdmin, requireUser } from "@/lib/auth";
import { cancelCheckIn, checkInParticipant } from "@/lib/check-in.mjs";
import { query, withTransaction } from "@/lib/db.mjs";
import { readEventLogoUpload } from "@/lib/event-logo.mjs";
import { hashPassword, verifyPassword } from "@/lib/password.mjs";
import { canManageEventTeam, completeActiveEvent, findAccessibleEvent, loadEvent, loadEventTeam } from "@/lib/events";
import { isId, localInput } from "@/lib/format";
import { isWhatsAppNumber } from "@/lib/whatsapp";
import { confirmRegistration } from "@/lib/whatsapp-registration.mjs";

const failure = (error) => ({ error });
const value = (form, key) => form.get(key) ?? "";
const name = z.string().trim().min(2).max(120);
const email = z.email().max(254).transform((input) => input.toLowerCase());
const password = z.string().min(12).max(128);

export async function login(_, form) {
  const parsed = z.object({ email, password: z.string().min(1).max(128) }).safeParse({
    email: value(form, "email").toString().trim(),
    password: value(form, "password"),
  });
  const invalid = failure("Email atau kata sandi tidak sesuai.");
  if (!parsed.success) return invalid;
  const { rows: attempts } = await query(
    `insert into login_limits (key,attempts,reset_at) values ($1,1,now() + interval '15 minutes')
     on conflict (key) do update set
       attempts = case when login_limits.reset_at <= now() then 1 else least(login_limits.attempts + 1, 11) end,
       reset_at = case when login_limits.reset_at <= now() then excluded.reset_at else login_limits.reset_at end
     returning attempts`, [digest(parsed.data.email)]);
  if (attempts[0].attempts > 10) return failure("Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.");
  const { rows } = await query("select id,password_hash from accounts where email = $1 and active and deleted_at is null", [parsed.data.email]);
  const verified = await verifyPassword(parsed.data.password, rows[0]?.password_hash);
  if (!verified || !rows[0]) return invalid;
  await deleteSession();
  if (!await createSession(rows[0].id, rows[0].password_hash)) return invalid;
  await query("delete from login_limits where key = $1 or reset_at <= now()", [digest(parsed.data.email)]);
  await query("delete from sessions where expires_at <= now()");
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

const eventSchema = z.object({
  name, description: z.string().trim().max(4000), location: z.string().trim().min(2).max(240),
  startsAt: z.iso.datetime({ local: true, precision: -1 }),
  endsAt: z.iso.datetime({ local: true, precision: -1 }),
  type: z.enum(["free", "paid"]), status: z.enum(["draft", "active", "completed", "archived"]),
});

export async function saveEvent(id, _, form) {
  const { user } = id ? await loadEvent(id) : { user: await requireUser() };
  const parsed = eventSchema.safeParse(Object.fromEntries(
    Object.keys(eventSchema.shape).map((key) => [key, value(form, key)]),
  ));
  if (!parsed.success) return failure("Periksa nama, lokasi, tanggal, dan detail event.");
  const data = parsed.data;
  const startsAt = new Date(data.startsAt + "+07:00");
  const endsAt = new Date(data.endsAt + "+07:00");
  if (!Number.isFinite(+startsAt) || !Number.isFinite(+endsAt) || localInput(startsAt) !== data.startsAt ||
      localInput(endsAt) !== data.endsAt || endsAt <= startsAt) {
    return failure("Waktu selesai harus setelah waktu mulai. Periksa kembali jadwal WIB.");
  }
  if (data.status === "archived" && user.role !== "super_admin") return failure("Arsip hanya dapat diatur oleh Super Admin.");
  const logo = await readEventLogoUpload(form.get("logo"));
  if (logo.error) return failure(logo.error);
  const removeLogo = value(form, "removeLogo") === "yes";
  const fields = [data.name, data.description, data.location, startsAt, endsAt, data.type, data.status];
  const savedId = await withTransaction(async (client) => {
    const { rows } = id ? await client.query(
      `update events e set name=$1,description=$2,location=$3,starts_at=$4,ends_at=$5,type=$6,status=$7
       where e.id=$8 and ($9::boolean or (e.status <> 'archived' and exists (
        select 1 from event_admins m where m.event_id=e.id and m.admin_id=$10
       ))) returning e.id`, [...fields, id, user.role === "super_admin", user.id]) : await client.query(
      `insert into events (name,description,location,starts_at,ends_at,type,status,created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`, [...fields, user.id]);
    const saved = rows[0]?.id;
    if (!saved) return null;
    if (!id && user.role === "admin") {
      await client.query("insert into event_admins (event_id,admin_id) values ($1,$2)", [saved, user.id]);
    }
    if (logo.image) {
      await client.query(`insert into event_logos (event_id,image) values ($1,$2)
        on conflict (event_id) do update set image = excluded.image`, [saved, logo.image]);
    } else if (removeLogo) {
      await client.query("delete from event_logos where event_id = $1", [saved]);
    }
    return saved;
  });
  if (!savedId) return failure("Event diarsipkan atau penugasan Anda sudah berubah.");
  revalidatePath("/dashboard");
  revalidatePath("/events");
  revalidatePath(`/events/${savedId}`);
  redirect(`/events/${savedId}`);
}

export async function completeEvent(eventId, returnToDashboard) {
  const { user } = await loadEvent(eventId);
  if (!await completeActiveEvent(eventId, user)) {
    return failure("Event sudah berubah atau akses Anda tidak tersedia. Muat ulang untuk melihat status terbaru.");
  }

  refreshAttendance(eventId);
  revalidatePath("/events");
  if (returnToDashboard) redirect(`/dashboard?eventId=${eventId}`);
}

export async function deleteEvent(id, _, form) {
  await requireSuperAdmin();
  await loadEvent(id);
  if (value(form, "confirm") !== "yes") return failure("Centang konfirmasi untuk menghapus event.");
  try {
    await query("delete from events where id = $1", [id]);
  } catch (error) {
    if (error.code === "23503") return failure("Event masih memiliki peserta. Anda dapat mengarsipkannya dari halaman Edit event.");
    throw error;
  }
  revalidatePath("/dashboard");
  redirect("/events");
}

const participantSchema = z.object({
  name,
  email: z.string().trim().pipe(z.union([z.literal(""), z.literal("-"), email])).transform((input) => input || "-"),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 ()-]{6,23}$/)
    .refine((phone) => phone.replace(/\D/g, "").length >= 7),
  address: z.string().trim().max(800).refine((input) => !input || input === "-" || input.length >= 3)
    .transform((input) => input || "-"),
  referral: name,
});

export async function saveParticipant(eventId, participantId, _, form) {
  const { event, user } = await loadEvent(eventId);
  if (participantId && !isId(participantId)) notFound();
  const parsed = participantSchema.safeParse(Object.fromEntries(
    Object.keys(participantSchema.shape).map((key) => [key, value(form, key)]),
  ));
  if (!parsed.success) return failure("Periksa nama, nomor WhatsApp, dan pemberi referal. Email dan alamat boleh dikosongkan.");
  const { name, email, phone, address, referral } = parsed.data;
  const values = [eventId, name, email, phone, address, referral];
  let savedId;
  try {
    const outcome = await withTransaction(async (client) => {
      const event = await client.query(`select e.id from events e
        where e.id=$1 and e.status <> 'archived' and ($2::boolean or exists (
          select 1 from event_admins m where m.event_id=e.id and m.admin_id=$3
        )) for update`, [eventId, user.role === "super_admin", user.id]);
      if (!event.rowCount) return "missing";

      const { rows: [phoneCheck] } = await client.query(`select
        exists(select 1 from participants p where p.event_id=$1 and p.id=$3
          and participant_phone_key(p.phone)=participant_phone_key($2)) as same_phone,
        exists(select 1 from participants p where p.event_id=$1 and p.id is distinct from $3
          and participant_phone_key(p.phone)=participant_phone_key($2)) as duplicate`,
        [eventId, phone, participantId]);
      if (!phoneCheck.same_phone && phoneCheck.duplicate) return "duplicate";

      const result = participantId
        ? await client.query(`update participants p set name=$2,email=$3,phone=$4,address=$5,referral=$6,
          phone_slot=case when participant_phone_key(p.phone)=participant_phone_key($4) then p.phone_slot else 1 end
          where p.event_id=$1 and p.id=$7 returning p.id`, [...values, participantId])
        : await client.query(`insert into participants (event_id,name,email,phone,address,referral)
          values ($1,$2,$3,$4,$5,$6) returning id`, values);
      return result.rows[0]?.id ?? "missing";
    });
    if (outcome === "duplicate") return failure("Nomor WhatsApp tersebut sudah terdaftar di event ini.");
    if (outcome === "missing") return failure("Peserta tidak ditemukan atau event diarsipkan.");
    savedId = outcome;
  } catch (error) {
    if (error.code === "23505" && error.constraint === "participants_event_phone_key") {
      return failure("Nomor WhatsApp tersebut sudah terdaftar di event ini.");
    }
    throw error;
  }
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");
  const confirmation = !participantId && event.status === "active" && event.whatsapp_confirm_registration
    ? await confirmRegistration(event, savedId, user).catch(() => "unknown") : null;
  redirect(`/events/${eventId}/participants${confirmation ? `?confirmation=${confirmation}` : ""}`);
}

export async function setPublicRegistration(eventId, _, form) {
  const { event, user } = await loadEvent(eventId);
  const enabled = form.get("enabled") === "yes";
  const result = await query(`update events e set public_registration_enabled=$2,
    public_website_enabled=public_website_enabled or $2
    where e.id=$1 and (not $2 or (e.type='free' and e.status='active' and e.starts_at > now()))
      and ($3::boolean or (e.status <> 'archived' and exists (
        select 1 from event_admins a where a.event_id=e.id and a.admin_id=$4
      )))`, [eventId, enabled, user.role === "super_admin", user.id]);
  if (!result.rowCount) return failure("Pendaftaran publik hanya bisa dibuka untuk event gratis yang aktif dan belum dimulai.");
  revalidatePath(`/${event.public_slug}`, "layout");
  revalidatePath(`/daftar/${eventId}`);
  revalidatePath(`/events/${eventId}`);
}

export async function setPublicWebsite(eventId, _, form) {
  const { event, user } = await loadEvent(eventId);
  const enabled = form.get("enabled") === "yes";
  const result = await query(`update events e set public_website_enabled=$2,
    public_registration_enabled=public_registration_enabled and $2
    where e.id=$1 and (not $2 or e.status in ('active', 'completed'))
      and ($3::boolean or (e.status <> 'archived' and exists (
        select 1 from event_admins a where a.event_id=e.id and a.admin_id=$4
      )))`, [eventId, enabled, user.role === "super_admin", user.id]);
  if (!result.rowCount) return failure("Situs publik tersedia untuk event aktif atau selesai.");
  revalidatePath(`/${event.public_slug}`, "layout");
  revalidatePath(`/daftar/${eventId}`);
  revalidatePath(`/events/${eventId}`);
}

export async function deleteParticipant(eventId, id, _, form) {
  await loadEvent(eventId);
  if (!isId(id)) notFound();
  if (value(form, "confirm") !== "yes") return failure("Centang konfirmasi untuk menghapus peserta.");
  try {
    const result = await query(
      `delete from participants p using events e
       where p.event_id=e.id and e.id=$1 and p.id=$2 and e.status <> 'archived'`, [eventId, id]);
    if (!result.rowCount) return failure("Peserta tidak ditemukan atau event diarsipkan.");
  } catch (error) {
    if (error.code === "23503") return failure("Peserta yang sudah hadir memiliki riwayat presensi.");
    throw error;
  }
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");
  redirect(`/events/${eventId}/participants`);
}

function refreshAttendance(eventId) {
  revalidatePath(`/events/${eventId}/participants`);
  revalidatePath(`/events/${eventId}/attendance`);
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");
}

export async function markParticipantPresent(eventId, participantId) {
  const user = await requireUser();
  if (!isId(eventId) || !isId(participantId)) notFound();

  const result = await checkInParticipant(eventId, user, participantId);
  if (!result.eligible) return failure("Presensi hanya tersedia untuk event aktif yang dapat Anda akses.");
  if (!result.name) return failure("Peserta tidak ditemukan pada event ini.");

  refreshAttendance(eventId);
  return null;
}

export async function cancelParticipantAttendance(eventId, participantId, checkedInAt) {
  const user = await requireUser();
  if (!isId(eventId) || !isId(participantId)) notFound();
  if (typeof checkedInAt !== "string" || !checkedInAt || checkedInAt.length > 50) {
    return failure("Waktu presensi tidak valid. Muat ulang halaman.");
  }

  const canceled = await cancelCheckIn(eventId, user, participantId, checkedInAt);
  refreshAttendance(eventId);
  if (!canceled) return failure("Presensi sudah berubah atau akses event tidak tersedia.");
  return null;
}

export async function setWhatsAppSent(eventId, participantId, recipient, sent) {
  const { user } = await loadEvent(eventId);
  if (!isId(participantId)) notFound();
  if (!isWhatsAppNumber(recipient) || typeof sent !== "boolean") return failure("Nomor WhatsApp peserta tidak valid.");

  const changeStatus = sent
    ? `insert into participant_whatsapp_sends (participant_id, recipient, marked_by)
       select id, $3, $4 from target on conflict (participant_id, recipient) do nothing`
    : `delete from participant_whatsapp_sends w using target t
       where w.participant_id = t.id and w.recipient = $3`;
  const { rows: [result] } = await query(
    `with target as (
       select p.id from participants p join events e on e.id = p.event_id
       where e.id = $1 and p.id = $2 and participant_phone_key(p.phone) = $3 and e.status <> 'archived'
         and ($5::boolean or exists (
           select 1 from event_admins m where m.event_id = e.id and m.admin_id = $4
         ))
       for share of p, e
     ), changed as (${changeStatus})
     select exists (select 1 from target) as eligible`, [eventId, participantId, recipient, user.id, user.role === "super_admin"]);
  if (!result.eligible) return failure("Status tidak bisa diubah. Muat ulang halaman dan periksa nomor peserta serta akses event.");

  revalidatePath(`/events/${eventId}/participants`);
  revalidatePath(`/events/${eventId}/qr`);
  revalidatePath(`/events/${eventId}/qr/${participantId}`);
}

export async function saveAdmin(id, _, form) {
  await requireSuperAdmin();
  if (id && !isId(id)) notFound();
  const parsed = z.object({
    name, email, password: id ? z.union([z.literal(""), password]) : password,
    active: z.enum(["yes", "no"]),
  }).safeParse({
    name: value(form, "name"), email: value(form, "email").toString().trim(),
    password: value(form, "password"), active: value(form, "active"),
  });
  if (!parsed.success) return failure("Periksa nama, email, dan kata sandi (12–128 karakter).");
  const { name: fullName, email: address, password: secret, active } = parsed.data;
  const hash = secret ? await hashPassword(secret) : null;
  try {
    if (id) {
      const result = await query(`with updated as (
        update accounts set name=$1,email=$2,password_hash=coalesce($3,password_hash),active=$4
        where id=$5 and role='admin' and deleted_at is null returning id
      ), revoked as (
        delete from sessions s using updated u where s.account_id=u.id and (not $4 or $3 is not null)
      ) select id from updated`, [fullName, address, hash, active === "yes", id]);
      if (!result.rowCount) notFound();
    } else {
      await query("insert into accounts (name,email,password_hash,active,role) values ($1,$2,$3,$4,'admin')",
        [fullName, address, hash, active === "yes"]);
    }
  } catch (error) {
    if (error.code === "23505") return failure("Email sudah digunakan.");
    throw error;
  }
  redirect("/settings/admins");
}

export async function deleteAdmin(id, _, form) {
  await requireSuperAdmin();
  if (!isId(id)) notFound();
  if (value(form, "confirm") !== "yes") return failure("Centang konfirmasi untuk menghapus akun.");
  await query(`with removed as (
    update accounts set active=false,deleted_at=now() where id=$1 and role='admin' and deleted_at is null returning id
  ), revoked as (delete from sessions s using removed r where s.account_id=r.id)
  delete from event_admins m using removed r where m.admin_id=r.id`, [id]);
  redirect("/settings/admins");
}

export async function assignAdmin(eventId, adminId, assign) {
  if (!isId(adminId) || typeof assign !== "boolean") notFound();
  const { user } = await loadEventTeam(eventId);
  if (adminId === user.id) notFound();
  await withTransaction(async (client) => {
    // Serialize team changes and recheck access after any preceding grant or revocation.
    await client.query("select id from events where id=$1 for no key update", [eventId]);
    const event = await findAccessibleEvent(eventId, user, client.query.bind(client));
    if (!event || !canManageEventTeam(event, user)) notFound();
    if (assign) {
      await client.query(`with eligible as (
        select id from accounts where id=$2 and role='admin' and active and deleted_at is null for update
      ) insert into event_admins (event_id,admin_id) select $1,id from eligible on conflict do nothing`, [eventId, adminId]);
    } else {
      await client.query("delete from event_admins where event_id=$1 and admin_id=$2", [eventId, adminId]);
    }
  });
  revalidatePath(`/events/${eventId}/team`);
}
