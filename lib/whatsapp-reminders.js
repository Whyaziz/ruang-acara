import { query } from "./db.mjs";
import { isWhatsAppNumber } from "./whatsapp.js";

export function reminderConfig() {
  const {
    WHATSAPP_ACCESS_TOKEN: token,
    WHATSAPP_PHONE_NUMBER_ID: phoneId,
    WHATSAPP_GRAPH_VERSION: version,
    WHATSAPP_REMINDER_TEMPLATE: template,
  } = process.env;
  return token?.trim() && template && /^\d+$/.test(phoneId) && /^v\d+\.0$/.test(version) && /^[a-z0-9_]+$/.test(template)
    ? { token: token.trim(), phoneId, version, template }
    : null;
}

export async function reminderRecipients(eventId) {
  const { rows } = await query(
    `select p.recipient, p.names, coalesce(r.status, 'pending') as status
     from (
       select participant_phone_key(phone) as recipient, array_agg(name order by id) as names
       from participants where event_id=$1 group by 1
     ) p left join event_whatsapp_reminders r on r.event_id=$1 and r.recipient=p.recipient
     order by lower(p.names[1]), p.recipient`, [eventId],
  );
  return rows.map((row) => ({ ...row, valid: isWhatsAppNumber(row.recipient) }));
}

export async function submitReminder(config, recipient, parameters, request = fetch) {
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

