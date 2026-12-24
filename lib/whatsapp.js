import { dateLabel } from "./format.js";

export const isWhatsAppNumber = (number) => typeof number === "string" && /^[1-9][0-9]{6,14}$/.test(number);

export function normalizeWhatsAppNumber(value) {
  if (typeof value !== "string" || !/^\+?[0-9][0-9 ()-]{5,30}$/.test(value.trim())) return null;
  const digits = value.replace(/\D/g, "");
  const phone = digits.startsWith("00") ? digits.slice(2) : digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return isWhatsAppNumber(phone) ? phone : null;
}

function contactLine(event) {
  return isWhatsAppNumber(event.whatsapp_contact_phone)
    ? [`*Narahubung acara*\nhttps://wa.me/${event.whatsapp_contact_phone}`]
    : [];
}

const ngopiSuksesEventName = "ngopi sukses: billionaire mindset in this economy";
const ngopiSuksesInfaq = [
  "Sebagai bentuk dukungan terhadap keberlangsungan acara, kami juga membuka kesempatan bagi teman-teman yang ingin berpartisipasi melalui infaq terbaiknya.",
  "Infaq dapat disalurkan melalui link berikut:\nhttps://hara.orderhero.id/landing/infaq-terbaik",
  "Infaq bersifat sukarela. Terima kasih banyak atas dukungannya, mas! Sampai bertemu di acara NGOPI SUKSES.",
];

const isNgopiSukses = (event) => event.name.trim().toLowerCase() === ngopiSuksesEventName;

export const defaultRegistrationTemplate = [
  "Assalamu’alaikum, {{nama}}. Terima kasih sudah mendaftar di *{{event}}*. Pendaftaran Anda sudah kami terima.",
  "{{ajakan_infaq}} Infaq bersifat sukarela.",
  "Sampai jumpa di acara!",
].join("\n\n");

export const defaultReminderTemplate = [
  "Assalamu’alaikum, Mas {{nama}}. Semoga dalam keadaan baik. 😊",
  "Kami ingin mengingatkan bahwa acara *{{event}}* akan berlangsung pada {{waktu}} di {{lokasi}}.",
  "Agar acara bisa dimulai tepat waktu, mohon hadir sekitar *{{jam_hadir}}* untuk presensi. {{petunjuk_qr}}",
  "📍 Lokasi Google Maps\n{{maps}}",
  "{{narahubung}}",
  "Semoga Allah memudahkan perjalanan dan memberi keselamatan hingga tiba di lokasi. Terima kasih, sampai bertemu! ☕",
].join("\n\n");

export const registrationTokens = ["nama", "event", "infaq", "ajakan_infaq"];
export const reminderTokens = ["nama", "event", "waktu", "lokasi", "jam_hadir", "maps", "petunjuk_qr", "narahubung"];

export function validWhatsAppTemplate(template, tokens) {
  return !template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g,
    (match, key) => tokens.includes(key) ? "" : match).includes("{{") &&
    !template.replace(/\{\{\s*[a-z_]+\s*\}\}/g, "").includes("}}");
}

function renderTemplate(template, values) {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_, key) =>
    Object.hasOwn(values, key) ? values[key] : "").trim();
}

export function eventInfaqLink(event) {
  return event.whatsapp_infaq_url ?? (isNgopiSukses(event) ? "https://hara.orderhero.id/landing/infaq-terbaik" : "");
}

export function eventMapsLink(event) {
  return event.whatsapp_maps_url ?? (isNgopiSukses(event) ? "https://maps.app.goo.gl/LTjdq1j8G2TG1bvy8" : "");
}

export function httpsLink(value) {
  if (typeof value !== "string" || value.length > 512) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && url.href.length <= 512 ? url.href : null;
  } catch {
    return null;
  }
}

export function whatsappRegistrationMessage(event, name) {
  const url = eventInfaqLink(event);
  const invitation = url
    ? `Jika berkenan memberikan infaq terbaik, silakan gunakan ${url}.`
    : "Jika berkenan memberikan infaq terbaik, silakan balas pesan ini untuk informasi selengkapnya.";
  return renderTemplate(event.whatsapp_registration_template || defaultRegistrationTemplate, {
    nama: name, event: event.name, infaq: url, ajakan_infaq: invitation,
  });
}

export function whatsappInvitationLink(event, participant) {
  if (!isWhatsAppNumber(participant.normalized_phone)) return null;
  const includesInfaq = isNgopiSukses(event);
  const greeting = includesInfaq
    ? ["Halo mas, terima kasih sudah melakukan konfirmasi pendaftaran acara NGOPI SUKSES!"]
    : [
        `Halo, ${participant.name}!`,
        `Terima kasih sudah mendaftar di *${event.name}*. Pendaftaran Anda sudah tercatat.`,
      ];
  const message = [
    ...greeting,
    `*Waktu* ${dateLabel(event.starts_at)}\n*Lokasi* ${event.location}`,
    "Berikut kartu *QR presensi* Anda. Mohon simpan dan tunjukkan kartu ini kepada petugas saat check-in.",
    ...contactLine(event),
    ...(includesInfaq ? ngopiSuksesInfaq : ["Sampai jumpa di acara!"]),
  ].join("\n\n");

  return `https://wa.me/${participant.normalized_phone}?text=${encodeURIComponent(message)}`;
}

export function mapsLink(value) {
  if (typeof value !== "string" || value.length > 512) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      (url.hostname === "maps.app.goo.gl" || url.hostname === "maps.google.com" ||
        (url.hostname === "www.google.com" && /^\/maps(?:\/|$)/.test(url.pathname)))
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function reminderParameters(event, names, locationLink) {
  return [
    names.join(" dan "),
    event.name,
    dateLabel(event.starts_at),
    event.location,
    dateLabel(new Date(new Date(event.starts_at).getTime() - 15 * 60_000)),
    locationLink,
  ].map((value) => value.replace(/\s+/g, " ").trim());
}

export function whatsappReminderMessage(event, names, locationLink, hasCard = false) {
  const [name, eventName, startsAt, venue, arrival, url] = reminderParameters(event, names, locationLink ?? "");
  const contact = contactLine(event)[0] ?? "";
  const template = event.whatsapp_reminder_template || defaultReminderTemplate;
  return renderTemplate(contact ? template : template.replace(/\{\{\s*narahubung\s*\}\}\n\n/g, ""), {
    nama: name, event: eventName, waktu: startsAt, lokasi: venue, jam_hadir: arrival, maps: url, narahubung: contact,
    petunjuk_qr: hasCard ? "Simpan undangan terlampir dan tunjukkan QR Anda saat check-in."
      : "Mohon siapkan QR presensi yang sudah dikirim, ya.",
  });
}

export function whatsappReminderLink(event, recipient, names, locationLink) {
  if (!isWhatsAppNumber(recipient)) return null;
  const location = mapsLink(locationLink);
  if (!location) return null;
  return `https://wa.me/${recipient}?text=${encodeURIComponent(whatsappReminderMessage(event, names, location))}`;
}
