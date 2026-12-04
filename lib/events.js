import { notFound } from "next/navigation";
import { requireUser } from "./auth";
import { query } from "./db.mjs";
import { fieldParam, isId, statuses } from "./format";
import { readPagination } from "./pagination.mjs";

const scope = `($1::boolean or exists (
  select 1 from event_admins m where m.event_id = e.id and m.admin_id = $2::bigint
))`;
const access = (user) => [user.role === "super_admin", user.id];

export async function loadEvent(eventId) {
  const user = await requireUser();
  if (!isId(eventId)) notFound();
  const { rows } = await query(`select e.*, exists (select 1 from event_logos l where l.event_id = e.id) as has_logo
    from events e where ${scope} and e.id = $3`,
    [...access(user), eventId]);
  if (!rows[0]) notFound();
  return { event: rows[0], user };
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

export async function recentEvents(user) {
  const { rows } = await query(`select e.* from events e where ${scope} order by e.id desc limit 5`, access(user));
  return rows;
}

export async function dashboard(user) {
  const { rows } = await query(
    `with visible as (select e.id, e.status from events e where ${scope})
     select (select count(*) from visible where status = 'active') as active,
            (select count(*) from participants p join visible v on v.id = p.event_id) as participants,
            (select count(*) from attendance a join visible v on v.id = a.event_id) as attendance`, access(user));
  return rows[0];
}

export async function recentAttendance(user) {
  const { rows } = await query(
    `with bounds as (select (now() at time zone 'Asia/Jakarta')::date as today),
     daily as (
       select (a.checked_in_at at time zone 'Asia/Jakarta')::date as day, count(*)::int as count
       from events e join attendance a on a.event_id = e.id cross join bounds b
       where ${scope}
         and a.checked_in_at >= ((b.today - 13)::timestamp at time zone 'Asia/Jakarta')
         and a.checked_in_at < ((b.today + 1)::timestamp at time zone 'Asia/Jakarta')
       group by 1
     )
     select to_char(b.today - 13 + days.offset_day, 'YYYY-MM-DD') as day, coalesce(d.count, 0) as count
     from bounds b cross join generate_series(0, 13) as days(offset_day)
     left join daily d on d.day = b.today - 13 + days.offset_day
     order by day`, access(user));
  return rows;
}

export async function eventCounts(eventId) {
  const { rows } = await query(
    `select (select count(*) from participants where event_id = $1) as participants,
            (select count(*) from attendance where event_id = $1) as attendance`, [eventId]);
  return rows[0];
}

const attendanceJoin = " left join attendance a on a.event_id = p.event_id and a.participant_id = p.id";
const whatsappJoin = " left join participant_whatsapp_sends w on w.participant_id = p.id and w.recipient = participant_phone_key(p.phone)";

export async function listParticipants(eventId, params = {}, statusFilter = "attendance") {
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
  const participants = "participants p";
  const page = await queryPage({
    columns: "p.id, p.name, p.email, p.phone, p.referral, a.checked_in_at, w.marked_at as whatsapp_sent_at",
    from: participants + attendanceJoin + whatsappJoin,
    countFrom: participants + (status ? (statusFilter === "whatsapp" ? whatsappJoin : attendanceJoin) : ""),
    conditions, sort: ["id"], values, params,
  });
  return { ...page, q, status };
}

export async function listAttendance(eventId, params = {}) {
  const q = searchTerm(params);
  const values = [eventId];
  const conditions = ["a.event_id = $1"];
  if (q) conditions.push(`p.name ilike $${values.push(`%${escaped(q)}%`)}`);
  const participants = "attendance a join participants p on p.event_id = a.event_id and p.id = a.participant_id";
  const page = await queryPage({
    columns: "a.participant_id, a.checked_in_at, p.name, u.name as operator",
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
