import { dateLabel } from "./format.js";

export const isWhatsAppNumber = (number) => typeof number === "string" && /^[1-9][0-9]{6,14}$/.test(number);

const ngopiSuksesEventName = "ngopi sukses: billionaire mindset in this economy";
const ngopiSuksesInfaq = [
  "Sebagai bentuk dukungan terhadap keberlangsungan acara, kami juga membuka kesempatan bagi teman-teman yang ingin berpartisipasi melalui infaq terbaiknya.",
  "Infaq dapat disalurkan melalui link berikut:\nhttps://hara.orderhero.id/landing/infaq-terbaik",
  "Infaq bersifat sukarela. Terima kasih banyak atas dukungannya, mas! Sampai bertemu di acara NGOPI SUKSES.",
];

export function whatsappInvitationLink(event, participant) {
  if (!isWhatsAppNumber(participant.normalized_phone)) return null;
  const isNgopiSukses = event.name.trim().toLowerCase() === ngopiSuksesEventName;
  const greeting = isNgopiSukses
    ? ["Halo mas, terima kasih sudah melakukan konfirmasi pendaftaran acara NGOPI SUKSES!"]
    : [
        `Halo, ${participant.name}!`,
        `Terima kasih sudah mendaftar di *${event.name}*. Pendaftaran Anda sudah tercatat.`,
      ];
  const message = [
    ...greeting,
    `*Waktu* ${dateLabel(event.starts_at)}\n*Lokasi* ${event.location}`,
    "Berikut kartu *QR presensi* Anda. Mohon simpan dan tunjukkan kartu ini kepada petugas saat check-in.",
    ...(isNgopiSukses ? ngopiSuksesInfaq : ["Sampai jumpa di acara!"]),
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

export function whatsappReminderLink(event, recipient, names, locationLink) {
  if (!isWhatsAppNumber(recipient)) return null;
  const location = mapsLink(locationLink);
  if (!location) return null;
  const [name, eventName, startsAt, venue, arrival, url] = reminderParameters(event, names, location);
  const message = [
    `Assalamu’alaikum, Mas ${name}. Semoga dalam keadaan baik. 😊`,
    `Kami ingin mengingatkan bahwa acara *${eventName}* akan berlangsung pada ${startsAt} di ${venue}.`,
    `Agar acara bisa dimulai tepat waktu, mohon hadir sekitar *${arrival}* untuk presensi. Mohon siapkan QR presensi yang sudah dikirim, ya.`,
    `📍 Lokasi Google Maps\n${url}`,
    "Semoga Allah memudahkan perjalanan dan memberi keselamatan hingga tiba di lokasi. Terima kasih, sampai bertemu! ☕",
  ].join("\n\n");
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}
