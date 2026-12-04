import sharp from "sharp";
import { query } from "./db.mjs";

export const eventLogoWidth = 440;
export const eventLogoHeight = 132;
const maxUploadBytes = 2 * 1024 * 1024;
const maxPixels = 16_000_000;
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function logoFormat(bytes) {
  if (bytes.subarray(0, 8).equals(pngSignature)) return "png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpeg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function readEventLogoUpload(file) {
  if (file === null || file === "" || (file instanceof File && file.size === 0)) return {};
  const invalid = { error: "Pilih logo PNG, JPG, atau WebP yang valid." };
  if (!(file instanceof File)) return invalid;
  if (file.size > maxUploadBytes) return { error: "Ukuran logo maksimal 2 MB." };

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const format = logoFormat(bytes);
    if (format === null) return invalid;
    const pipeline = sharp(bytes, { limitInputPixels: maxPixels });
    const metadata = await pipeline.metadata();
    if (metadata.format !== format || (metadata.pages ?? 1) > 1) return invalid;
    const image = await pipeline.rotate().resize(eventLogoWidth, eventLogoHeight, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    }).png().toBuffer();
    return { image };
  } catch {
    return invalid;
  }
}

export async function getEventLogo(eventId) {
  const { rows } = await query("select image from event_logos where event_id = $1", [eventId]);
  return rows[0]?.image ?? null;
}
