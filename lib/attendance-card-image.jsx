import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { attendanceCardHeight, attendanceCardWidth, attendanceQrImage, attendanceQrSize } from "@/lib/attendance-card.mjs";
import { eventLogoHeight, eventLogoWidth, getEventLogo } from "@/lib/event-logo.mjs";

const pngUrl = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;

async function platformSymbol() {
  const asset = await readFile(join(process.cwd(), "public", "brand", "ruang-acara-symbol.svg"));
  return pngUrl(await sharp(asset).resize(52, 52).png().toBuffer());
}

export async function renderAttendanceCard(event, participant) {
  const [logo, qr, symbol] = await Promise.all([
    event.has_logo ? getEventLogo(event.id) : null,
    attendanceQrImage(participant.qr_token),
    platformSymbol(),
  ]);

  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", flexDirection: "column",
      alignItems: "center", backgroundColor: "#eaf2ff", color: "#171717",
    }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
        height: 190, width: "100%", padding: "20px 62px 0", fontWeight: 700,
        fontSize: event.name.length > 55 ? 32 : 44, lineHeight: 1.12, wordBreak: "break-word",
      }}>
        {logo
          ? <img src={pngUrl(logo)} width={eventLogoWidth} height={eventLogoHeight} alt={event.name} />
          : event.name}
      </div>
      <div style={{ display: "flex", backgroundColor: "white", borderRadius: 22, padding: 12 }}>
        <img src={qr} width={attendanceQrSize} height={attendanceQrSize} alt="QR presensi" />
      </div>
      <div style={{
        position: "absolute", bottom: 0, left: 0, width: "100%", minHeight: 134,
        display: "flex", alignItems: "flex-end", justifyContent: "space-between",
      }}>
        <div style={{
          display: "flex", flexDirection: "column", justifyContent: "center", gap: 5,
          width: 443, padding: "5px 20px 31px 34px",
        }}>
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: 1.5, color: "#0045bf" }}>PESERTA</span>
          <span style={{ fontSize: participant.name.length > 55 ? 18 : 25, fontWeight: 700, lineHeight: 1.16, wordBreak: "break-word" }}>
            {participant.name}
          </span>
          <span style={{ fontSize: 18, color: "#44526a" }}>RUA-{participant.id}</span>
        </div>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center", gap: 9,
          width: 197, height: 109, borderTopLeftRadius: 48,
          backgroundColor: "#14233f", color: "white",
        }}>
          <img src={symbol} width={43} height={43} alt="" style={{ backgroundColor: "white", borderRadius: 9 }} />
          <div style={{ display: "flex", flexDirection: "column", fontSize: 21, fontWeight: 700, lineHeight: 1 }}>
            <span>Ruang</span><span>Acara</span>
          </div>
        </div>
      </div>
    </div>,
    {
      width: attendanceCardWidth,
      height: attendanceCardHeight,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

export async function renderInvitationImage(event, participants) {
  const cards = await Promise.all(participants.map(async (participant) =>
    Buffer.from(await (await renderAttendanceCard(event, participant)).arrayBuffer())));
  if (cards.length === 1) return cards[0];
  return sharp({ create: {
    width: attendanceCardWidth, height: attendanceCardHeight * cards.length, channels: 3, background: "white",
  } }).composite(cards.map((input, index) => ({ input, left: 0, top: index * attendanceCardHeight }))).png().toBuffer();
}
