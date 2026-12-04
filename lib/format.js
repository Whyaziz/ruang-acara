export const statuses = { draft: "Draf", active: "Aktif", completed: "Selesai", archived: "Diarsipkan" };
export const eventTypes = { free: "Gratis", paid: "Berbayar" };
export const zone = "Asia/Jakarta";
const formatter = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: zone });
const inputFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export const dateLabel = (date) => date ? formatter.format(new Date(date)) + " WIB" : "—";
export const localInput = (date) => date ? inputFormatter.format(new Date(date)).replace(" ", "T") : "";
export const isId = (value) => typeof value === "string" && /^[1-9]\d{0,17}$/.test(value);
export const fieldParam = (value) => typeof value === "string" ? value : "";
