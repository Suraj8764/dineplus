import crypto from "crypto";
import QRCode from "qrcode";

export function generateTableQrToken(restaurantSlug: string, tableNumber: string): string {
  const base = `${restaurantSlug}-${tableNumber}`;
  const random = crypto.randomBytes(8).toString("hex");
  return `${base}-${random}`;
}

export function buildTableQrUrl(
  restaurantSlug: string,
  tableNumber: string,
  qrToken: string,
  baseUrl?: string
): string {
  const origin =
    baseUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const cleanOrigin = origin.replace(/\/$/, "");
  return `${cleanOrigin}/r/${encodeURIComponent(restaurantSlug)}/table/${encodeURIComponent(
    tableNumber
  )}?token=${encodeURIComponent(qrToken)}`;
}

export async function generateQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    margin: 1,
    color: {
      dark: "#1d1b15",
      light: "#ffffff",
    },
    errorCorrectionLevel: "M",
  });
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    margin: 1,
    width: 360,
    color: {
      dark: "#1d1b15",
      light: "#ffffff",
    },
    errorCorrectionLevel: "M",
  });
}
