import PDFDocument from "pdfkit";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { dateLabel } from "./format.js";

const columns = [
  ["No", 28], ["Nama", 145], ["WhatsApp", 95], ["Email", 185],
  ["Referal", 105], ["Kehadiran", 78], ["Waktu hadir (WIB)", 142],
];
const margin = 32;
const width = columns.reduce((sum, [, size]) => sum + size, 0);
const font = () => readFileSync(join(process.cwd(), "public/fonts/geist-regular.ttf"));

export function participantPdf(event, filters, firstBatch, fetchBatch) {
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin, autoFirstPage: false,
    info: { Title: `Peserta - ${event.name}` } });
  const stream = Readable.toWeb(doc);
  let y = 0, page = 0, number = 0;
  const face = font();
  doc.registerFont("Geist", face);
  const text = (value, x, top, w, h, size = 9, color = "#172b42") => {
    doc.font("Geist").fontSize(size).fillColor(color)
      .text(String(value || "-"), x, top, { width: w, height: h, ellipsis: true, lineGap: 1 });
  };
  const newPage = () => {
    doc.addPage(); page++;
    text("DAFTAR PESERTA", margin, 25, 400, 18, 9, "#28598e");
    text(event.name, margin, 42, 650, 38, 17);
    text(`Halaman ${page}`, 725, 30, 80, 18, 9, "#526477");
    y = 88;
    doc.rect(margin, y, width, 24).fill("#173c68");
    let x = margin;
    for (const [label, w] of columns) { text(label, x + 4, y + 6, w - 8, 16, 8, "#ffffff"); x += w; }
    y += 24;
  };
  const addRow = (row) => {
    const cells = [String(number + 1), row.name, row.phone, row.email, row.referral,
      row.checked_in_at ? "Hadir" : "Belum hadir", row.checked_in_at ? dateLabel(row.checked_in_at) : "-"];
    doc.font("Geist").fontSize(9);
    const heights = cells.map((v, i) => doc.heightOfString(String(v || "-"), { width: columns[i][1] - 8, lineGap: 1 }));
    const h = Math.min(100, Math.max(25, Math.max(...heights) + 10));
    if (y + h > doc.page.height - 32) newPage();
    doc.rect(margin, y, width, h).fill(number % 2 ? "#ffffff" : "#f1f5f9");
    let x = margin;
    cells.forEach((v, i) => { const w = columns[i][1]; text(v, x + 4, y + 5, w - 8, h - 8); x += w; });
    doc.moveTo(margin, y + h).lineTo(margin + width, y + h).strokeColor("#dce4ed").lineWidth(0.4).stroke();
    y += h; number++;
  };
  // Start producing after the response stream is attached. Fetch bounded batches by id.
  queueMicrotask(async () => {
    try {
      newPage();
      let batch = firstBatch;
      if (!batch.length) text("Tidak ada peserta yang cocok dengan filter.", margin + 4, y + 8, 500, 20);
      while (batch.length) {
        for (const row of batch) addRow(row);
        if (batch.length < 250) break;
        batch = await fetchBatch(event.id, filters, batch.at(-1).id);
      }
      doc.end();
    } catch (error) { doc.destroy(error); }
  });
  return stream;
}
