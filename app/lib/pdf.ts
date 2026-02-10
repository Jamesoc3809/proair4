import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { SubmitPayload } from "./schema";

function wrapText(text: string, maxLen: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line: string[] = [];
  for (const w of words) {
    const next = [...line, w].join(" ");
    if (next.length > maxLen) {
      if (line.length) lines.push(line.join(" "));
      line = [w];
    } else line.push(w);
  }
  if (line.length) lines.push(line.join(" "));
  return lines;
}

export async function buildOrderPdf(payload: SubmitPayload) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const pageSize: [number, number] = [842, 595]; // A4 landscape
  let page = pdf.addPage(pageSize);
  let { width, height } = page.getSize();

  const margin = 36;
  let y = height - margin;

  const drawHeader = () => {
    page.drawText("PRO-AIR SUPPLIES – ORDER", { x: margin, y: y - 22, size: 18, font: fontBold });
    page.drawText("(Submitted via Quick Order App)", { x: margin + 265, y: y - 20, size: 10, font, color: rgb(0.35,0.38,0.43) });
    y -= 40;
  };

  const drawCustomer = () => {
    const c = payload.customer;
    const blockW = width - margin*2;
    const blockH = 125;

    page.drawRectangle({ x: margin, y: y - blockH, width: blockW, height: blockH, borderColor: rgb(0.75,0.78,0.82), borderWidth: 1 });
    page.drawText("Customer Details", { x: margin + 10, y: y - 18, size: 12, font: fontBold });

    const rows = [
      ["Company", c.companyName],
      ["Contact", c.contactName],
      ["Phone", c.phone],
      ["Email", c.email],
      ["Delivery Date", c.deliveryDate],
      ["P.O. Number", c.poNumber],
      ["Delivery Address", c.deliveryAddress],
    ];

    let ky = y - 36;
    for (const [k,v] of rows) {
      page.drawText(`${k}:`, { x: margin + 10, y: ky, size: 10, font: fontBold });
      const lines = wrapText(String(v), 92);
      page.drawText(lines[0] ?? "", { x: margin + 140, y: ky, size: 10, font });
      ky -= 14;
      if (k === "Delivery Address" && lines.length > 1) {
        page.drawText(lines.slice(1,3).join(" / "), { x: margin + 140, y: ky, size: 10, font });
        ky -= 14;
      }
    }

    y -= (blockH + 16);
  };

  const drawTableHeader = () => {
    const cols = [
      { key: "category", label: "Category", w: 120 },
      { key: "sku", label: "SKU", w: 90 },
      { key: "productName", label: "Product Name", w: 318 },
      { key: "packingType", label: "Packing Type", w: 120 },
      { key: "packQty", label: "Pack Qty", w: 70 },
      { key: "qty", label: "Order Qty", w: 70 },
    ];
    const rowH = 18;
    let x = margin;
    for (const col of cols) {
      page.drawRectangle({ x, y: y - rowH, width: col.w, height: rowH, color: rgb(0.95,0.96,0.97), borderColor: rgb(0.85,0.87,0.9), borderWidth: 1 });
      page.drawText(col.label, { x: x + 6, y: y - 13, size: 9, font: fontBold });
      x += col.w;
    }
    y -= rowH;
    return { cols, rowH };
  };

  drawHeader();
  drawCustomer();
  const { cols, rowH } = drawTableHeader();

  for (const line of payload.lines) {
    if (y < margin + 60) {
      page = pdf.addPage(pageSize);
      ({ width, height } = page.getSize());
      y = height - margin;
      drawHeader();
      drawTableHeader();
    }

    let x = margin;
    for (const col of cols) {
      page.drawRectangle({ x, y: y - rowH, width: col.w, height: rowH, borderColor: rgb(0.9,0.91,0.93), borderWidth: 1 });
      const val = String((line as any)[col.key] ?? "");
      const truncated = val.length > 60 ? val.slice(0, 57) + "…" : val;
      page.drawText(truncated, { x: x + 6, y: y - 13, size: 9, font });
      x += col.w;
    }
    y -= rowH;
  }

  const notesY = Math.max(y - 12, margin + 14);
  page.drawText("Notes:", { x: margin, y: notesY, size: 10, font: fontBold });
  const noteLines = wrapText(payload.customer.notes || "", 130).slice(0,3);
  page.drawText(noteLines.join(" "), { x: margin + 55, y: notesY, size: 10, font });

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}
