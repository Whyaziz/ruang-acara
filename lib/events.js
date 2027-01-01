import { notFound } from "next/navigation";
import { requireUser } from "./auth";
import { query } from "./db.mjs";
import { fieldParam, isId, statuses } from "./format";
import { readPagination } from "./pagination.mjs";

const scope = `($1::boolean or exists (
  select 1 from event_admins m where m.event_id = e.id and m.admin_id = $2::bigint
))`;
const access = (user) => [user.role === "super_admin", user.id];

export async function findAccessibleEvent(eventId, user, runQuery = query) {
  if (!isId(eventId)) return null;
  const { rows } = await runQuery(`select e.*, exists (select 1 from event_infaq i where i.event_id=e.id) as has_infaq,
    exists (select 1 from event_logos l where l.event_id = e.id) as has_logo
    from events e where ${scope} and e.id = $3`,
    [...access(user), eventId]);
  return rows[0] ?? null;
}

export async function loadEvent(eventId) {
  const user = await requireUser();
  const event = await findAccessibleEvent(eventId, user);
  if (!event) notFound();
  return { event, user };
}

export async function completeActiveEvent(eventId, user) {
  const result = await query(`update events e set status = 'completed'
    where ${scope} and e.id = $3 and e.status = 'active'`, [...access(user), eventId]);
  return result.rowCount === 1;
}

export function canManageEventTeam(event, user) {
  return user.role === "super_admin" || event.created_by === user.id;
}

export async function loadEventTeam(eventId) {
  const { event, user } = await loadEvent(eventId);
  if (!canManageEventTeam(event, user)) notFound();
  return { event, user };
}

export async function findAccessibleAttendanceChange(eventId, user, participantId = null, checkedInAt = null) {
  const { rows } = await query(`select p.name from events e
    left join attendance a on a.event_id = e.id and a.participant_id = $4 and a.checked_in_at = $5
    left join participants p on p.event_id = a.event_id and p.id = a.participant_id
    where ${scope} and e.id = $3`, [...access(user), eventId, participantId, checkedInAt]);
  return rows[0] ?? null;
}

const searchTerm = (params) => fieldParam(params.q).trim().slice(0, 100);
const escaped = (value) => value.replace(/[\\%_]/g, "\\$&");

async function queryPage({ columns, from, countFrom = from, conditions, sort, values, params }) {
  const { page: requestedPage, pageSize } = readPagination(params);
  const pageParam = `$${values.length + 1}::bigint`;
  const sizeParam = `$${values.length + 2}::bigint`;
  const where = conditions.join(" and ");
  const order = (alias) => sort.map((column) => `${alias}.${column} desc`).join(", ");
  const { rows } = await query(
    `with tally as (
       select count(*) as total from ${countFrom} where ${where}
     ), paging as (
       select total, greatest(1, (total + ${sizeParam} - 1) / ${sizeParam}) as total_pages from tally
     )
     select paging.total as pagination_total, paging.total_pages as pagination_total_pages,
            least(${pageParam}, paging.total_pages) as pagination_current, items.*
     from paging
     left join lateral (
       select * from (
         select ${columns} from ${from} where ${where}
       ) result
       order by ${order("result")}
       limit ${sizeParam} offset (least(${pageParam}, paging.total_pages) - 1) * ${sizeParam}
     ) items on true
     order by ${order("items")}`, [...values, requestedPage, pageSize]);

  const { pagination_total, pagination_total_pages, pagination_current } = rows[0];
  return {
    rows: Number(pagination_total) === 0 ? [] : rows.map(
      ({ pagination_total, pagination_total_pages, pagination_current, ...row }) => row,
    ),
    total: Number(pagination_total),
    totalPages: Number(pagination_total_pages),
    currentPage: Number(pagination_current),
    pageSize,
  };
}

export async function listEvents(user, params = {}) {
  const q = searchTerm(params);
  const status = Object.hasOwn(statuses, fieldParam(params.status)) ? params.status : "";
  const values = access(user);
  const conditions = [scope];
  if (status) conditions.push(`e.status = $${values.push(status)}`);
  if (q) conditions.push(`e.name ilike $${values.push(`%${escaped(q)}%`)}`);
  const page = await queryPage({ columns: "e.*", from: "events e", conditions, sort: ["id"], values, params });
  return { ...page, q, status };
}

export async function dashboardEvents(user, requestedId) {
  const { rows } = await query(`select e.id, e.name, e.status, e.starts_at, e.ends_at, e.location
    from events e where ${scope}
    order by (e.id = $3::bigint) desc nulls last,
      case when e.status = 'active' and now() between e.starts_at and e.ends_at then 0
           when e.status = 'active' and e.starts_at > now() then 1
           when e.status = 'active' then 2
           when e.status = 'archived' then 4
           else 3 end,
      case when e.status = 'active' and e.starts_at > now() then e.starts_at end asc,
      e.starts_at desc, e.id desc
    limit 30`, [...access(user), isId(requestedId) ? requestedId : null]);
  return rows;
}

const eventCountColumns = (eventId) => `
  (select count(*) from participants where event_id = ${eventId}) as participants,
  (select count(*) from attendance where event_id = ${eventId}) as attendance`;

export async function eventDashboard(eventId, user) {
  const { rows } = await query(`select ${eventCountColumns("e.id")},
    coalesce((select json_agg(recent order by recent.checked_in_at desc, recent.participant_id::bigint desc) from (
      select a.participant_id::text as participant_id, p.name, a.checked_in_at
      from attendance a join participants p on p.event_id = a.event_id and p.id = a.participant_id
      where a.event_id = e.id
      order by a.checked_in_at desc, a.participant_id desc limit 5
    ) recent), '[]'::json) as recent,
    coalesce((select json_agg(hourly order by hourly.hour) from (
      select (extract(epoch from date_trunc('hour', a.checked_in_at, 'Asia/Jakarta')) * 1000)::double precision as hour,
             count(*)::int as count
      from attendance a
      where a.event_id = e.id and a.checked_in_at >= date_trunc('day', e.starts_at, 'Asia/Jakarta')
        and a.checked_in_at < (((e.ends_at at time zone 'Asia/Jakarta')::date + 1)::timestamp at time zone 'Asia/Jakarta')
      group by 1
    ) hourly), '[]'::json) as hourly
    from events e where ${scope} and e.id = $3`, [...access(user), eventId]);
  return rows[0] ?? null;
}

export async function eventCounts(eventId) {
  const { rows } = await query(`select ${eventCountColumns("$1")}`, [eventId]);
  return rows[0];
}

const attendanceJoin = " left join attendance a on a.event_id = p.event_id and a.participant_id = p.id";
const whatsappJoin = " left join participant_whatsapp_sends w on w.participant_id = p.id and w.recipient = participant_phone_key(p.phone)";

function participantFilters(eventId, params, statusFilter) {
  const q = searchTerm(params);
  const allowedStatuses = statusFilter === "whatsapp" ? ["sent", "unsent"] : ["present", "absent"];
  const status = allowedStatuses.includes(params.status) ? params.status : "";
  const values = [eventId];
  const conditions = ["p.event_id = $1"];
  if (q) {
    const position = values.push(`%${escaped(q)}%`);
    const referral = statusFilter === "attendance" ? ` or p.referral ilike $${position}` : "";
    conditions.push(`(p.name ilike $${position} or p.email ilike $${position}${referral})`);
  }
  if (status === "present") conditions.push("a.participant_id is not null");
  if (status === "absent") conditions.push("a.participant_id is null");
  if (status === "sent") conditions.push("w.participant_id is not null");
  if (status === "unsent") conditions.push("w.participant_id is null");
  return { q, status, values, conditions };
}

export async function listParticipants(eventId, params = {}, statusFilter = "attendance") {
  const { q, status, values, conditions } = participantFilters(eventId, params, statusFilter);
  const participants = "participants p";
  const page = await queryPage({
    columns: "p.id, p.name, p.email, p.phone, p.referral, a.checked_in_at, a.checked_in_at::text as check_in_version, w.marked_at as whatsapp_sent_at",
    from: participants + attendanceJoin + whatsappJoin,
    countFrom: participants + (status ? (statusFilter === "whatsapp" ? whatsappJoin : attendanceJoin) : ""),
    conditions, sort: ["id"], values, params,
  });
  return { ...page, q, status };
}

// Keyset pagination keeps exports independent of the table's current page.
export async function participantExportBatch(eventId, params = {}, beforeId = null) {
  const { values, conditions } = participantFilters(eventId, params, "attendance");
  if (beforeId !== null) conditions.push(`p.id < $${values.push(beforeId)}::bigint`);
  const { rows } = await query(`select p.id, p.name, p.phone, p.email, p.referral, a.checked_in_at
    from participants p ${attendanceJoin}
    where ${conditions.join(" and ")} order by p.id desc limit 250`, values);
  return rows;
}


const whatsappHistoryStatuses = ["processing", "accepted", "rejected", "unknown", "unavailable"];

export async function listWhatsAppHistory(eventId, params = {}) {
  const q = searchTerm(params);
  const status = whatsappHistoryStatuses.includes(params.status) ? params.status : "";
  const values = [eventId];
  const conditions = ["true"];
  if (q) conditions.push(`entry.recipient ilike $${values.push(`%${escaped(q)}%`)}`);
  if (status) conditions.push(`entry.status = $${values.push(status)}`);
  const from = `(
    select 'registration:' || c.participant_id as id, 'registration' as kind, 'gowa' as provider,
           c.recipient, c.updated_at as sent_at, c.status
    from participant_registration_confirmations c join participants p on p.id=c.participant_id
    where p.event_id=$1
    union all
    select 'reminder:' || r.recipient, 'reminder', r.provider, r.recipient, r.requested_at, r.status
    from event_whatsapp_reminders r where r.event_id=$1
  ) entry`;
  const page = await queryPage({ columns: "entry.*", from, conditions, sort: ["sent_at", "id"], values, params });
  return { ...page, q, status };
}

export async function listAttendance(eventId, params = {}) {
  const q = searchTerm(params);
  const values = [eventId];
  const conditions = ["a.event_id = $1"];
  if (q) conditions.push(`p.name ilike $${values.push(`%${escaped(q)}%`)}`);
  const participants = "attendance a join participants p on p.event_id = a.event_id and p.id = a.participant_id";
  const page = await queryPage({
    columns: "a.participant_id, a.checked_in_at, a.checked_in_at::text as check_in_version, p.name, u.name as operator",
    from: `${participants} join accounts u on u.id = a.checked_in_by`,
    countFrom: q ? participants : "attendance a",
    conditions, sort: ["checked_in_at", "participant_id"], values, params,
  });
  return { ...page, q };
}

export async function loadParticipant(eventId, participantId) {
  if (!isId(participantId)) notFound();
  const { rows } = await query(
    `select p.*, participant_phone_key(p.phone) as normalized_phone,
      w.marked_at as whatsapp_sent_at, u.name as whatsapp_sent_by
     from participants p ${whatsappJoin} left join accounts u on u.id = w.marked_by
     where p.event_id = $1 and p.id = $2`, [eventId, participantId]);
  if (!rows[0]) notFound();
  return rows[0];
}

export async function listAdmins(params = {}, eventId) {
  const q = searchTerm(params);
  const values = [];
  const conditions = ["u.role = 'admin'", "u.deleted_at is null"];
  const assignment = eventId
    ? `exists (select 1 from event_admins m where m.event_id = $${values.push(eventId)} and m.admin_id = u.id)`
    : "false";
  if (q) {
    const position = values.push(`%${escaped(q)}%`);
    conditions.push(`(u.name ilike $${position} or u.email ilike $${position})`);
  }
  const page = await queryPage({
    columns: `u.id, u.name, u.email, u.active, ${assignment} as assigned`,
    from: "accounts u", conditions, sort: ["id"], values, params,
  });
  return { ...page, q };
}
