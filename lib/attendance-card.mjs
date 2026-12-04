import QRCode from "qrcode";

export const attendanceCardWidth = 640;
export const attendanceCardHeight = 760;
export const attendanceQrSize = 384;

export function attendanceQrImage(token) {
  return QRCode.toDataURL(token, { width: attendanceQrSize, margin: 4, errorCorrectionLevel: "M" });
}
