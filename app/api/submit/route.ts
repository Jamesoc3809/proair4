import { NextResponse } from "next/server";
import { SubmitSchema } from "../../lib/schema";
import { buildOrderPdf } from "../../lib/pdf";
import { sendOrderEmails } from "../../lib/email";

export const runtime = "nodejs";

function makeSubject(company: string, po: string, dateISO: string) {
  const poPart = po ? `PO ${po}` : "PO N/A";
  return `New Order – ${company} – ${poPart} – ${dateISO}`;
}

export async function POST(req: Request) {
  try {

    const body = await req.json();
    const parsed = SubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.flatten() }, { status: 400 });
    }

    const payload = parsed.data;
    const dateISO = new Date().toISOString().slice(0, 10);
    const lines = payload.lines.filter(l => (l.qty ?? 0) > 0);

    if (lines.length === 0) return NextResponse.json({ ok: false, error: "No items with quantity > 0" }, { status: 400 });

    const clean = { ...payload, lines };
    const pdf = await buildOrderPdf(clean);

    const from = process.env.FROM_EMAIL || "sales@pro-airsupplies.net.au";
    const salesTo = process.env.SALES_EMAIL || "sales@pro-airsupplies.net.au";
    const subject = makeSubject(clean.customer.companyName, clean.customer.poNumber, dateISO);

    const text =
`Company: ${clean.customer.companyName}
Contact: ${clean.customer.contactName}
Phone: ${clean.customer.phone}
Email: ${clean.customer.email}
Delivery Date: ${clean.customer.deliveryDate}
P.O. Number: ${clean.customer.poNumber}
Delivery Address: ${clean.customer.deliveryAddress}

Items ordered: ${lines.length}
`;

    const filename = `Pro-Air_Order_${clean.customer.companyName.replace(/[^a-z0-9]+/gi,"_")}_${clean.customer.poNumber.replace(/[^a-z0-9]+/gi,"_") || "PO"}.pdf`;

    await sendOrderEmails({ from, salesTo, customerTo: clean.customer.email, subject, text, pdfBytes: pdf, filename });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "Server error" }, { status: 500 });
  }
}
