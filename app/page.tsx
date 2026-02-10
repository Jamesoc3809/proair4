"use client";

import items from "./data/items.json";
import { useMemo, useState } from "react";

type Item = {
  category: string;
  sku: string;
  productName: string;
  packingType: string;
  packQty: string;
};

type Customer = {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  deliveryAddress: string;
  deliveryDate: string;
  poNumber: string;
  notes: string;
};

export default function Page() {
  const [customer, setCustomer] = useState<Customer>({
    companyName: "",
    contactName: "",
    phone: "",
    email: "",
    deliveryAddress: "",
    deliveryDate: "",
    poNumber: "",
    notes: ""
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [qty, setQty] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ kind: "idle"|"sending"|"success"|"error"; message?: string }>({ kind: "idle" });

  const categories = useMemo(() => {
    const set = new Set<string>();
    (items as Item[]).forEach(i => set.add(i.category || "Uncategorised"));
    return ["All", ...Array.from(set).sort()];
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items as Item[]).filter(i => {
      const cat = i.category || "Uncategorised";
      if (category !== "All" && cat !== category) return false;
      if (!q) return true;
      return (i.sku || "").toLowerCase().includes(q) || (i.productName || "").toLowerCase().includes(q);
    });
  }, [search, category]);

  const orderedLines = useMemo(() => {
    const lines: any[] = [];
    for (const i of items as Item[]) {
      const raw = qty[i.sku] ?? "";
      if (!raw) continue;
      const n = Number(raw);
      if (!Number.isInteger(n) || n <= 0) continue;
      lines.push({
        sku: i.sku,
        category: i.category || "Uncategorised",
        productName: i.productName,
        packingType: i.packingType,
        packQty: i.packQty,
        qty: n
      });
    }
    return lines;
  }, [qty]);

  const orderedCount = orderedLines.length;

  function setCust<K extends keyof Customer>(k: K, v: Customer[K]) {
    setCustomer(prev => ({ ...prev, [k]: v }));
  }

  function onQtyChange(sku: string, val: string) {
    if (val === "") return setQty(prev => ({ ...prev, [sku]: "" }));
    if (!/^[0-9]+$/.test(val)) return;
    const cleaned = val.replace(/^0+/, "");
    setQty(prev => ({ ...prev, [sku]: cleaned }));
  }

  async function submit() {
    setStatus({ kind: "sending" });

    const required: (keyof Customer)[] = ["companyName","contactName","phone","email","deliveryAddress","deliveryDate","poNumber"];
    for (const k of required) {
      if (!String(customer[k] || "").trim()) {
        setStatus({ kind: "error", message: `Please fill: ${pretty(k)}` });
        return;
      }
    }
    if (orderedCount === 0) {
      setStatus({ kind: "error", message: "Please enter at least one Order Qty (whole number)." });
      return;
    }

    const res = await fetch("/api/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ customer, lines: orderedLines })
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      setStatus({ kind: "error", message: typeof json?.error === "string" ? json.error : "Could not submit order. Please try again." });
      return;
    }
    setStatus({ kind: "success", message: "Order sent! Check your email for confirmation." });
  }

  return (
    <div className="grid" style={{ gap: 14 }}>
      <div className="card" style={{ padding: 16 }}>
        <h1 className="h1">Pro-Air Supplies – Quick Order</h1>
        <div className="muted">Enter whole-number quantities only. Submit emails a PDF to sales@pro-airsupplies.net.au and sends you a confirmation.</div>

        <div className="grid" style={{ marginTop: 14 }}>
          <div className="row">
            <Field label="Company Name" value={customer.companyName} onChange={v => setCust("companyName", v)} />
            <Field label="Contact Name" value={customer.contactName} onChange={v => setCust("contactName", v)} />
            <Field label="Phone" value={customer.phone} onChange={v => setCust("phone", v)} />
          </div>
          <div className="row">
            <Field label="Email" value={customer.email} onChange={v => setCust("email", v)} />
            <Field label="Required Delivery Date" value={customer.deliveryDate} onChange={v => setCust("deliveryDate", v)} placeholder="YYYY-MM-DD" />
            <Field label="P.O. Number" value={customer.poNumber} onChange={v => setCust("poNumber", v)} />
          </div>
          <div className="row">
            <div style={{ flex: 3, minWidth: 380 }}>
              <div className="label">Delivery Address</div>
              <textarea className="textarea" value={customer.deliveryAddress} onChange={e => setCust("deliveryAddress", e.target.value)} placeholder="Street, suburb, state, postcode" />
            </div>
          </div>
          <div className="row">
            <div style={{ flex: 3, minWidth: 380 }}>
              <div className="label">Notes (optional)</div>
              <textarea className="textarea" value={customer.notes} onChange={e => setCust("notes", e.target.value)} placeholder="Anything we should know?" />
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row">
          <div style={{ flex: 2, minWidth: 260 }}>
            <div className="label">Search (SKU or Product)</div>
            <input className="input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." />
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="label">Category</div>
            <select className="select" value={category} onChange={e => setCategory(e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 180, alignSelf: "flex-end" }}>
            <button className="btn btnGhost" onClick={() => { setSearch(""); setCategory("All"); }}>Clear filters</button>
          </div>
        </div>

        <div style={{ marginTop: 14 }} className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>SKU</th>
                <th>Product Name</th>
                <th>Packing Type</th>
                <th>Pack Qty</th>
                <th className="qty">Order Qty</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.sku}>
                  <td>{i.category || "Uncategorised"}</td>
                  <td><b>{i.sku}</b></td>
                  <td>{i.productName}</td>
                  <td>{i.packingType}</td>
                  <td>{i.packQty}</td>
                  <td>
                    <input
                      className="input qty"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="0"
                      value={qty[i.sku] ?? ""}
                      onChange={e => onQtyChange(i.sku, e.target.value)}
                    />
                    <div className="muted small">whole #</div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="muted">No items match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="stickyBar">
          <div className="stickyInner">
            <div className="badge">
              <span>Items ordered</span>
              <span>{orderedCount}</span>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              {status.kind === "error" && <span className="error">{status.message}</span>}
              {status.kind === "success" && <span className="success">{status.message}</span>}
              <button className="btn btnPrimary" onClick={submit} disabled={status.kind === "sending"}>
                {status.kind === "sending" ? "Sending…" : "Submit Order"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function pretty(k: string) {
  return k.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase());
}

function Field(props: { label: string; value: string; onChange: (v: string)=>void; placeholder?: string }) {
  return (
    <div style={{ flex: 1, minWidth: 220 }}>
      <div className="label">{props.label}</div>
      <input className="input" value={props.value} onChange={e => props.onChange(e.target.value)} placeholder={props.placeholder} />
    </div>
  );
}
