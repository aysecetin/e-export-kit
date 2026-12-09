/**
 * Geist Regular (SIL OFL 1.1, see public/fonts/OFL.txt) for PDFs that need
 * Turkish letters (ş, ğ, ı, İ). jsPDF's built-in fonts are Latin-1 only.
 */
import type { jsPDF } from "jspdf";

export const PDF_FONT = "Geist";
const FILE = "Geist-Regular.ttf";

export function registerPdfFont(doc: jsPDF, base64: string): void {
  doc.addFileToVFS(FILE, base64);
  doc.addFont(FILE, PDF_FONT, "normal");
  doc.setFont(PDF_FONT, "normal");
}

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

let cached: Promise<string> | null = null;

/** Browser only: fetches the font once per page load. */
export function loadPdfFont(): Promise<string> {
  cached ??= fetch(`/fonts/${FILE}`)
    .then((r) => {
      if (!r.ok) throw new Error(`Font request failed: ${r.status}`);
      return r.arrayBuffer();
    })
    .then(toBase64)
    .catch((e) => {
      cached = null; // allow a retry
      throw e;
    });
  return cached;
}
