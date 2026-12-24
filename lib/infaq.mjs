import { query } from "./db.mjs";
import { readPagination } from "./pagination.mjs";

export const labels = { pending: "Menunggu", verified: "Terverifikasi", rejected: "Ditolak" };

export async function dashboard(id, params) {
  const { page, pageSize } = readPagination(params);
  const q = typeof params.q === "string" ? params.q.trim().slice(0,100) : "";
  const status = typeof params.status === "string" && Object.hasOwn(labels,params.status) ? params.status : "";
  const filter = "p.event_id=$1 and ($2='' or p.status=$2) and strpos(lower(p.donor),lower($3))>0";
  const values = [id,status,q];
  const {rows: groups} = await query(`select p.status,count(*)::int as count,sum(amount) as amount,
    count(*) filter(where ${filter})::int as matches from infaq_proofs p where p.event_id=$1 group by p.status`,values);
  const total = groups.reduce((n,g)=>n+g.matches,0);
  const totalPages = Math.max(1, Math.ceil(total/pageSize));
  const currentPage = Math.min(page,totalPages);
  const {rows} = await query(`select p.id,p.donor,p.amount,p.status,p.revision,p.created_at,
    r.note,r.reviewed_at,a.name as reviewer from infaq_proofs p
    left join infaq_reviews r on r.proof_id=p.id and r.revision=p.revision
    left join accounts a on a.id=r.reviewer where ${filter}
    order by p.created_at desc,p.id desc limit $4 offset $5`,[...values,pageSize,(currentPage-1)*pageSize]);
  return {groups,rows,total,totalPages,currentPage,pageSize,q,status};
}

export async function reviewProof(eventId, userId, proofId, revision, status, rawNote) {
  const note = String(rawNote || "").trim().replace(/\s+/g," ");
  if (!Object.hasOwn(labels,status) || !note || note.length>100) return {error:"Lengkapi referensi atau alasan."};
  try {
    const result = await query(`with changed as (
      update infaq_proofs p set revision=revision+1,status=$5,
        reference=case when $5='verified' then replace($6,' ','') end
      where event_id=$1 and id=$3 and revision=$4 and (status='pending') <> ($5='pending')
        and exists (select 1 from accounts a where a.id=$2 and active and deleted_at is null
          and (role='super_admin' or exists(select 1 from event_admins where event_id=$1 and admin_id=a.id)))
      returning id,revision,status
    ) insert into infaq_reviews(proof_id,revision,reviewer,status,note) select id,revision,$2,status,$6 from changed`,
    [eventId,userId,proofId,revision,status,note]);
    return result.rowCount ? {success:true} : {error:"Data sudah berubah. Muat ulang halaman."};
  } catch (err) {
    if (err.constraint === "infaq_transaction_idx") return {error:"Referensi sudah digunakan di event ini."};
    throw err;
  }
}
