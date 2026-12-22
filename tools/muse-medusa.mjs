#!/usr/bin/env node
// Muse <-> LAMSA Medusa Admin API bridge (local/self-hosted; Medusa commerce MCP is Cloud-only).
// Credentials: env MEDUSA_ADMIN_API_KEY (secret API key) + MEDUSA_BACKEND_URL, or ~/.config/lamsa/env
// Usage: node tools/muse-medusa.mjs products [search] | product <id> | draft-test | set-status <id> <draft|published>
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
const envFile = `${homedir()}/.config/lamsa/env`;
if (existsSync(envFile)) for (const l of readFileSync(envFile, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
const BASE = (process.env.MEDUSA_BACKEND_URL || "http://localhost:9000").replace(/\/$/, "");
const KEY = process.env.MEDUSA_ADMIN_API_KEY;
if (!KEY) { console.error("MEDUSA_ADMIN_API_KEY missing (see MUSE-MEDUSA-AR.md)"); process.exit(1); }
async function api(path, opts = {}) {
  const r = await fetch(`${BASE}${path}`, { ...opts, headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(KEY + ":").toString("base64")}`, ...(opts.headers || {}) } });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 300) }; }
  if (!r.ok) throw new Error(`${r.status} ${path}: ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}
const [cmd, a, b] = process.argv.slice(2);
if (cmd === "products") {
  const q = a ? `&q=${encodeURIComponent(a)}` : "";
  const { products, count } = await api(`/admin/products?limit=20${q}&fields=id,title,handle,status`);
  console.log(`count=${count}`); for (const p of products) console.log(p.id, p.status, p.title);
} else if (cmd === "product") {
  console.log(JSON.stringify((await api(`/admin/products/${a}`)).product, null, 1).slice(0, 3000));
} else if (cmd === "set-status") {
  if (!["draft", "published"].includes(b)) throw new Error("status draft|published");
  const { product } = await api(`/admin/products/${a}`, { method: "POST", body: JSON.stringify({ status: b }) });
  console.log("updated", product.id, product.status, product.title);
} else if (cmd === "draft-test") {
  // Safe: create a draft, read it back, delete it.
  const { product } = await api(`/admin/products`, { method: "POST", body: JSON.stringify({ title: "MUSE TEST DRAFT - delete me", status: "draft", options: [{ title: "Size", values: ["M"] }], variants: [{ title: "M", options: { Size: "M" }, prices: [{ amount: 1, currency_code: "mad" }] }] }) });
  console.log("created draft", product.id, product.status);
  const back = await api(`/admin/products/${product.id}`);
  console.log("read back", back.product.title);
  await api(`/admin/products/${product.id}`, { method: "DELETE" });
  console.log("deleted test draft OK");
} else { console.error("commands: products [search] | product <id> | set-status <id> <draft|published> | draft-test"); process.exit(1); }
