import { query } from "./db.mjs";
import { resolveGowaSender, submitGowaImage } from "./gowa.mjs";
import { isWhatsAppNumber, reminderParameters, whatsappReminderMessage } from "./whatsapp.js";

function metaReminderConfig() {
  const {
    WHATSAPP_ACCESS_TOKEN: token,
    WHATSAPP_PHONE_NUMBER_ID: phoneId,
    WHATSAPP_GRAPH_VERSION: version,
    WHATSAPP_REMINDER_TEMPLATE: template,
  } = process.env;
  return token?.trim() && template && /^\d+$/.test(phoneId) && /^v\d+\.0$/.test(version) && /^[a-z0-9_]+$/.test(template)
    ? { provider: "meta", token: token.trim(), phoneId, version, template }
    : null;
}

export async function reminderChannel(event) {
  if (process.env.GOWA_URL || event.whatsapp_contact_phone) return resolveGowaSender(event.whatsapp_contact_phone);
  if (!process.env.GOWA_URL) {
    const config = metaReminderConfig();
    if (config) return { config };
  }
  return { error: "Sambungkan GOWA untuk mengaktifkan pengiriman WhatsApp." };
}

export async function reminderRecipients(eventId) {
  const { rows } = await query(
    `select p.recipient, p.names, r.provider, coalesce(r.status, 'pending') as status
     from (
       select participant_phone_key(phone) as recipient, array_agg(name order by id) as names
       from participants where event_id=$1 group by 1
     ) p left join event_whatsapp_reminders r on r.event_id=$1 and r.recipient=p.recipient
     order by lower(p.names[1]), p.recipient`, [eventId],
  );
  return rows.map((row) => ({ ...row, valid: isWhatsAppNumber(row.recipient) }));
}

export async function submitReminder(config, recipient, event, names, locationLink, image, request = fetch) {
  if (config.provider === "gowa") {
    return submitGowaImage(config, recipient, whatsappReminderMessage(event, names, locationLink, true), image, request);
  }

  const parameters = reminderParameters(event, names, locationLink);
  try {
    const response = await request(`https://graph.facebook.com/${config.version}/${config.phoneId}/messages`, {
      method: "POST",
      redirect: "error",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipient,
        type: "template",
        template: {
          name: config.template,
          language: { code: "id" },
          components: [{
            type: "body",
            parameters: parameters.map((text) => ({ type: "text", text })),
          }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await response.json();
    const id = body?.messages?.[0]?.id;
    if (response.ok && typeof id === "string" && id) return { status: "accepted", id };
    if (response.status >= 400 && response.status < 500 && Number.isSafeInteger(body?.error?.code)) {
      return { status: "rejected", code: body.error.code };
    }
  } catch {
    // A timeout or unreadable response may happen after Meta accepts the request.
  }
  return { status: "unknown" };
}

