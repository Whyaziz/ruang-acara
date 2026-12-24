import { isWhatsAppNumber, normalizeWhatsAppNumber } from "./whatsapp.js";

function gatewayConfig() {
  const { GOWA_URL, GOWA_USERNAME, GOWA_PASSWORD } = process.env;
  if (!GOWA_URL || !GOWA_USERNAME || !GOWA_PASSWORD) return null;
  try {
    const url = new URL(GOWA_URL);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash ||
        (url.protocol !== "https:" && !(loopback && url.protocol === "http:"))) return null;
    return {
      baseUrl: url.href.replace(/\/+$/, ""),
      authorization: `Basic ${Buffer.from(`${GOWA_USERNAME}:${GOWA_PASSWORD}`).toString("base64")}`,
    };
  } catch {
    return null;
  }
}

const phoneFromJid = (jid) => typeof jid === "string"
  ? jid.match(/^([1-9]\d{6,14})(?:\.\d+)?(?::\d+)?@s\.whatsapp\.net$/)?.[1]
  : undefined;

function gatewayOptions(config, timeout = 2_500) {
  return {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(timeout),
    headers: { Authorization: config.authorization },
  };
}

export async function resolveGowaSender(preferredPhone, request = fetch) {
  const config = gatewayConfig();
  if (!config) return { numbers: [], error: "GOWA belum dikonfigurasi di server." };

  try {
    const response = await request(`${config.baseUrl}/devices`, gatewayOptions(config));
    if (!response.ok) throw new Error();
    const { results } = await response.json();
    const devices = results ?? [];
    if (!Array.isArray(devices)) throw new Error();

    const candidates = devices.filter((item) =>
      item?.state === "logged_in" && typeof item.id === "string" && /^[\w-]{1,100}$/.test(item.id));
    const verified = await Promise.allSettled(candidates.map(async (device) => {
      const options = gatewayOptions(config);
      const reply = await request(`${config.baseUrl}/app/status`, {
        ...options, headers: { ...options.headers, "X-Device-Id": encodeURIComponent(device.id) },
      });
      if (!reply.ok) throw new Error();
      const { results: account } = await reply.json();
      const phone = phoneFromJid(account?.jid);
      if (!phone || account.device_id !== device.id || account.is_connected !== true || account.is_logged_in !== true) return null;
      return { phone, deviceId: device.id };
    }));

    if (verified.some((result) => result.status === "rejected")) {
      return { numbers: [], error: "Status perangkat GOWA belum bisa dipastikan. Coba cek lagi." };
    }
    const accounts = new Map(verified.flatMap(({ value }) => value ? [[value.phone, value]] : []));
    const numbers = [...accounts.keys()].sort();
    const selected = accounts.get(preferredPhone) ?? (numbers.length === 1 ? accounts.get(numbers[0]) : null);
    if (!selected) return { numbers, error: numbers.length
      ? "Pilih nomor pengirim untuk event ini."
      : "Belum ada nomor WhatsApp yang terhubung ke GOWA." };
    return { numbers, config: { ...config, provider: "gowa", deviceId: selected.deviceId, senderPhone: selected.phone } };
  } catch {
    return { numbers: [], error: "GOWA tidak dapat diakses. Periksa layanan lalu coba lagi." };
  }
}

export async function eventWhatsAppContact(event) {
  if (!process.env.GOWA_URL) return event.whatsapp_contact_phone;
  const { config } = await resolveGowaSender(event.whatsapp_contact_phone);
  return config?.senderPhone ?? null;
}

export function submitGowaMessage(config, recipient, message, request = fetch) {
  return sendGowa(config, recipient, "/send/message", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: `${recipient}@s.whatsapp.net`, message }),
  }, request);
}

export function submitGowaImage(config, recipient, caption, image, request = fetch) {
  const body = new FormData();
  body.set("phone", `${recipient}@s.whatsapp.net`);
  body.set("caption", caption);
  body.set("image", new Blob([image], { type: "image/png" }), "undangan-presensi.png");
  return sendGowa(config, recipient, "/send/image", { body }, request);
}

async function sendGowa(config, recipient, path, options, request) {
  if (!isWhatsAppNumber(recipient)) return { status: "rejected" };
  try {
    const response = await request(`${config.baseUrl}${path}`, {
      ...options,
      method: "POST", redirect: "error", signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: config.authorization,
        "X-Device-Id": encodeURIComponent(config.deviceId),
        ...options.headers,
      },
    });
    const body = await response.json();
    const id = body?.results?.message_id;
    if (response.ok && typeof id === "string" && id.trim()) return { status: "accepted", id };
    if (response.status >= 400 && response.status < 500 && body?.status === response.status) {
      return { status: "rejected", code: response.status };
    }
  } catch {
    // A timeout or unreadable response may happen after the message was submitted.
  }
  return { status: "unknown" };
}

// GOWA can report its own public URL. Fetch only its QR file from our configured gateway.
export async function pairGowaSender(phone, request = fetch) {
  const config = gatewayConfig();
  if (!config) return { error: "Layanan GOWA belum dikonfigurasi di server." };
  try {
    const requestGateway = (path, args = {}) => {
      const options = gatewayOptions(config, 8_000);
      return request(`${config.baseUrl}${path}`, {
        ...options, ...args, headers: { ...options.headers, ...args.headers },
      });
    };
    const list = await requestGateway("/devices");
    if (!list.ok) throw new Error();
    const { results } = await list.json();
    const devices = results ?? [];
    if (!Array.isArray(devices)) throw new Error();

    const slotId = "ruang-acara";
    const matchesPhone = (device) => isWhatsAppNumber(phone) &&
      (phoneFromJid(device?.jid) === phone || normalizeWhatsAppNumber(device?.phone_number) === phone);
    const slot = devices.find((device) => device?.id === slotId);
    const device = devices.find((item) => matchesPhone(item) && item.state === "logged_in") ??
      devices.find(matchesPhone) ?? slot;
    if (device && (typeof device.id !== "string" || !/^[\w-]{1,100}$/.test(device.id))) throw new Error();
    const deviceId = device?.id ?? slotId;
    const path = `/devices/${encodeURIComponent(deviceId)}`;

    if (device && (matchesPhone(device) || device.jid || device.phone_number || device.state === "logged_in")) {
      const response = await requestGateway(`${path}/status`);
      if (!response.ok) throw new Error();
      const { results: status } = await response.json();
      if (status?.is_logged_in && status.is_connected) return { message: "Nomor sudah terhubung ke GOWA." };
      // Reconnect a saved session first. QR pairing is used once GOWA clears the old session.
      if (status?.jid || status?.is_logged_in) {
        const reconnect = await requestGateway(`${path}/reconnect`, { method: "POST" });
        return reconnect.ok ? { message: "GOWA sedang menyambungkan ulang. Cek status koneksi." }
          : { error: "GOWA gagal menyambungkan ulang perangkat." };
      }
    }

    if (!device) {
      const created = await requestGateway("/devices", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ device_id: slotId }) });
      if (!created.ok) throw new Error();
    }
    const response = await requestGateway(`${path}/login`);
    if (!response.ok) throw new Error();
    const { results: login } = await response.json();
    if (typeof login?.qr_link !== "string") throw new Error();
    const url = new URL(login.qr_link, config.baseUrl);
    if (!/^\/statics\/(?:images\/)?qrcode\/[a-z0-9_-]+\.png$/i.test(url.pathname)) throw new Error();
    const image = await requestGateway(url.pathname);
    if (!image.ok || !image.body || !/^image\/png(?:;|$)/i.test(image.headers.get("content-type") ?? "")) throw new Error();

    const chunks = [];
    let length = 0;
    const reader = image.body.getReader();
    try {
      for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        length += chunk.value.length;
        if (length > 256 * 1024) {
          await reader.cancel();
          throw new Error();
        }
        chunks.push(chunk.value);
      }
    } finally {
      reader.releaseLock();
    }
    const png = Buffer.concat(chunks);
    if (png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error();
    const ttl = Number.isInteger(login.qr_duration) && login.qr_duration > 0 ? Math.min(login.qr_duration, 120) : 30;
    return { qrImage: `data:image/png;base64,${png.toString("base64")}`, expiresAt: Date.now() + ttl * 1000 };
  } catch {
    return { error: "GOWA gagal menyiapkan QR. Periksa koneksi layanan lalu coba lagi." };
  }
}
